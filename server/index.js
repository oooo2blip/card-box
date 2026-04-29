const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const getNow = () => new Date().toISOString();

const WIKILINK_REGEX = /\[\[([^\]]+)\]\]/g;

function parseWikiLinks(content, currentCardId) {
  const links = [];
  if (!content) return links;
  
  let match;
  const regex = new RegExp(WIKILINK_REGEX);
  
  while ((match = regex.exec(content)) !== null) {
    const linkTitle = match[1].trim();
    if (linkTitle) {
      const targetCard = db.getCardByTitle(linkTitle);
      if (targetCard && targetCard.id !== currentCardId) {
        links.push({
          from_card_id: currentCardId,
          to_card_id: targetCard.id,
          referenced_title: linkTitle
        });
      } else if (!targetCard) {
        links.push({
          from_card_id: currentCardId,
          to_card_id: null,
          referenced_title: linkTitle
        });
      }
    }
  }
  
  const uniqueLinks = [];
  const seen = new Set();
  
  for (const link of links) {
    const key = `${link.from_card_id}-${link.to_card_id || 'pending:' + link.referenced_title}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueLinks.push(link);
    }
  }
  
  return uniqueLinks;
}

function updateReferences(cardId, content) {
  db.prepare('DELETE FROM card_references WHERE from_card_id = ?').run(cardId);
  
  const links = parseWikiLinks(content, cardId);
  
  for (const link of links) {
    if (link.to_card_id) {
      const id = uuidv4();
      db.prepare(`
        INSERT INTO card_references (id, from_card_id, to_card_id, referenced_title, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, link.from_card_id, link.to_card_id, link.referenced_title, getNow());
    }
  }
}

function createVersion(card) {
  const versions = db.getVersions(card.id);
  const versionNum = versions.length + 1;
  
  const id = uuidv4();
  const tagsStr = JSON.stringify(card.tags || []);
  
  db.prepare(`
    INSERT INTO card_versions (id, card_id, version, title, content, tags, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, card.id, versionNum, card.title, card.content, tagsStr, getNow());
}

function calculateSimilarity(card1, card2) {
  let score = 0;
  
  const tags1 = new Set(card1.tags || []);
  const tags2 = new Set(card2.tags || []);
  
  const commonTags = [...tags1].filter(t => tags2.has(t));
  if (commonTags.length > 0) {
    const unionTags = new Set([...tags1, ...tags2]).size;
    score += (commonTags.length / unionTags) * 50;
  }
  
  const words1 = new Set(
    (card1.title + ' ' + (card1.content || ''))
      .toLowerCase()
      .split(/[\s，。、；：？！,.?!;:]+/)
      .filter(w => w.length > 1)
  );
  const words2 = new Set(
    (card2.title + ' ' + (card2.content || ''))
      .toLowerCase()
      .split(/[\s，。、；：？！,.?!;:]+/)
      .filter(w => w.length > 1)
  );
  
  const commonWords = [...words1].filter(w => words2.has(w));
  if (commonWords.length > 0) {
    const unionWords = new Set([...words1, ...words2]).size;
    score += (commonWords.length / unionWords) * 30;
  }
  
  if (card1.type === card2.type) {
    score += 20;
  }
  
  return Math.round(score);
}

function getRecommendations(cardId, limit = 5) {
  const currentCard = db.getCardById(cardId);
  if (!currentCard) return [];
  
  const allCards = db.getAllCards().filter(c => c.id !== cardId);
  
  const relatedIds = new Set();
  const backlinks = db.getBacklinks(cardId);
  const forwardLinks = db.getForwardLinks(cardId);
  
  backlinks.forEach(r => relatedIds.add(r.from_card_id));
  forwardLinks.forEach(r => relatedIds.add(r.to_card_id));
  
  const availableCards = allCards.filter(c => !relatedIds.has(c.id));
  
  const scoredCards = availableCards.map(card => ({
    ...card,
    score: calculateSimilarity(currentCard, card),
    commonTags: (card.tags || []).filter(t => (currentCard.tags || []).includes(t))
  }));
  
  scoredCards.sort((a, b) => b.score - a.score);
  
  return scoredCards.slice(0, limit).filter(c => c.score > 0);
}

function highlightText(text, searchTerm) {
  if (!searchTerm || !text) return text;
  
  const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

function getSearchSnippet(content, searchTerm, maxLength = 150) {
  if (!content || !searchTerm) return content?.substring(0, maxLength) || '';
  
  const lowerContent = content.toLowerCase();
  const lowerTerm = searchTerm.toLowerCase();
  const index = lowerContent.indexOf(lowerTerm);
  
  if (index === -1) {
    return content.substring(0, maxLength) + (content.length > maxLength ? '...' : '');
  }
  
  const start = Math.max(0, index - 50);
  const end = Math.min(content.length, index + searchTerm.length + 100);
  
  let snippet = content.substring(start, end);
  
  if (start > 0) snippet = '...' + snippet;
  if (end < content.length) snippet = snippet + '...';
  
  return snippet;
}

// 卡片 API
app.get('/api/cards', (req, res) => {
  const { search, tags, type, favorite, pinned } = req.query;
  
  let query = `SELECT * FROM cards WHERE 1=1`;
  const params = [];
  
  if (search) {
    query += ` AND (title LIKE ? OR content LIKE ?)`;
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }
  
  if (tags) {
    const tagArray = tags.split(',');
    query += ` AND (`;
    tagArray.forEach((tag, index) => {
      if (index > 0) query += ` OR `;
      query += `tags LIKE ?`;
      params.push(`%"${tag}"%`);
    });
    query += `)`;
  }
  
  if (type) {
    query += ` AND type = ?`;
    params.push(type);
  }
  
  if (favorite !== undefined) {
    query += ` AND is_favorite = ?`;
    params.push(favorite === 'true' ? 1 : 0);
  }
  
  if (pinned !== undefined) {
    query += ` AND is_pinned = ?`;
    params.push(pinned === 'true' ? 1 : 0);
  }
  
  query += ` ORDER BY is_pinned DESC, is_favorite DESC, created_at DESC`;
  
  try {
    const rows = db.prepare(query).all(...params);
    const cards = rows.map(row => ({
      ...row,
      tags: JSON.parse(row.tags || '[]'),
      is_favorite: Boolean(row.is_favorite),
      is_pinned: Boolean(row.is_pinned)
    }));
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/cards/:id', (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
    
    if (!row) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    const card = {
      ...row,
      tags: JSON.parse(row.tags || '[]'),
      is_favorite: Boolean(row.is_favorite),
      is_pinned: Boolean(row.is_pinned)
    };
    
    res.json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cards', (req, res) => {
  const { title, content, tags, type, is_favorite, is_pinned } = req.body;
  
  const id = uuidv4();
  const now = getNow();
  const tagsStr = JSON.stringify(tags || []);
  
  try {
    const stmt = db.prepare(`
      INSERT INTO cards (id, title, content, tags, type, is_favorite, is_pinned, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      title || '',
      content || '',
      tagsStr,
      type || 'concept',
      is_favorite ? 1 : 0,
      is_pinned ? 1 : 0,
      now,
      now
    );
    
    updateReferences(id, content);
    
    const newCard = {
      id,
      title: title || '',
      content: content || '',
      tags: tags || [],
      type: type || 'concept',
      is_favorite: Boolean(is_favorite),
      is_pinned: Boolean(is_pinned),
      created_at: now,
      updated_at: now
    };
    
    createVersion(newCard);
    
    res.json(newCard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cards/:id', (req, res) => {
  const { title, content, tags, type, is_favorite, is_pinned } = req.body;
  
  const now = getNow();
  const tagsStr = JSON.stringify(tags || []);
  
  try {
    const currentCard = db.getCardById(req.params.id);
    if (currentCard) {
      createVersion(currentCard);
    }
    
    const stmt = db.prepare(`
      UPDATE cards
      SET title = ?, content = ?, tags = ?, type = ?, is_favorite = ?, is_pinned = ?, updated_at = ?
      WHERE id = ?
    `);
    
    const result = stmt.run(
      title || '',
      content || '',
      tagsStr,
      type || 'concept',
      is_favorite ? 1 : 0,
      is_pinned ? 1 : 0,
      now,
      req.params.id
    );
    
    if (result.changes === 0) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    updateReferences(req.params.id, content);
    
    const updatedCard = {
      id: req.params.id,
      title: title || '',
      content: content || '',
      tags: tags || [],
      type: type || 'concept',
      is_favorite: Boolean(is_favorite),
      is_pinned: Boolean(is_pinned),
      updated_at: now
    };
    
    res.json(updatedCard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/cards/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM card_relations WHERE from_card_id = ? OR to_card_id = ?').run(req.params.id, req.params.id);
    
    const result = db.prepare('DELETE FROM cards WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    res.json({ message: '卡片已删除' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 卡片关系 API
app.get('/api/relations', (req, res) => {
  const { cardId } = req.query;
  
  let query = `SELECT * FROM card_relations WHERE 1=1`;
  const params = [];
  
  if (cardId) {
    query += ` AND (from_card_id = ? OR to_card_id = ?)`;
    params.push(cardId, cardId);
  }
  
  try {
    const rows = db.prepare(query).all(...params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/relations', (req, res) => {
  const { from_card_id, to_card_id, relation_type } = req.body;
  
  if (!from_card_id || !to_card_id || !relation_type) {
    res.status(400).json({ error: '缺少必要参数' });
    return;
  }
  
  if (from_card_id === to_card_id) {
    res.status(400).json({ error: '不能与自身建立关系' });
    return;
  }
  
  const id = uuidv4();
  const now = getNow();
  
  try {
    const stmt = db.prepare(`
      INSERT INTO card_relations (id, from_card_id, to_card_id, relation_type, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, from_card_id, to_card_id, relation_type, now);
    
    res.json({
      id,
      from_card_id,
      to_card_id,
      relation_type,
      created_at: now
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/relations/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM card_relations WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      res.status(404).json({ error: '关系不存在' });
      return;
    }
    
    res.json({ message: '关系已删除' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 双链引用 API
app.get('/api/cards/:id/references', (req, res) => {
  try {
    const card = db.getCardById(req.params.id);
    if (!card) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    const forwardLinks = db.getForwardLinks(req.params.id);
    const backlinks = db.getBacklinks(req.params.id);
    
    const forwardWithCards = forwardLinks.map(ref => {
      const toCard = db.getCardById(ref.to_card_id);
      return {
        ...ref,
        to_card: toCard ? { id: toCard.id, title: toCard.title, type: toCard.type } : null
      };
    });
    
    const backlinksWithCards = backlinks.map(ref => {
      const fromCard = db.getCardById(ref.from_card_id);
      return {
        ...ref,
        from_card: fromCard ? { id: fromCard.id, title: fromCard.title, type: fromCard.type } : null
      };
    });
    
    res.json({
      forward: forwardWithCards,
      backlinks: backlinksWithCards
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/cards/:id/backlinks', (req, res) => {
  try {
    const card = db.getCardById(req.params.id);
    if (!card) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    const backlinks = db.getBacklinks(req.params.id);
    
    const backlinksWithCards = backlinks.map(ref => {
      const fromCard = db.getCardById(ref.from_card_id);
      return {
        ...ref,
        from_card: fromCard ? { id: fromCard.id, title: fromCard.title, type: fromCard.type, tags: fromCard.tags } : null
      };
    });
    
    res.json(backlinksWithCards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 推荐卡片 API
app.get('/api/cards/:id/recommendations', (req, res) => {
  try {
    const { limit = 5 } = req.query;
    const recommendations = getRecommendations(req.params.id, parseInt(limit));
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 版本历史 API
app.get('/api/cards/:id/versions', (req, res) => {
  try {
    const card = db.getCardById(req.params.id);
    if (!card) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    const versions = db.getVersions(req.params.id);
    const versionsWithTags = versions.map(v => ({
      ...v,
      tags: JSON.parse(v.tags || '[]')
    }));
    
    res.json(versionsWithTags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/versions/:versionId', (req, res) => {
  try {
    const version = db.getVersion(req.params.versionId);
    if (!version) {
      res.status(404).json({ error: '版本不存在' });
      return;
    }
    
    res.json({
      ...version,
      tags: JSON.parse(version.tags || '[]')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cards/:id/restore/:versionId', (req, res) => {
  try {
    const card = db.getCardById(req.params.id);
    if (!card) {
      res.status(404).json({ error: '卡片不存在' });
      return;
    }
    
    const version = db.getVersion(req.params.versionId);
    if (!version || version.card_id !== req.params.id) {
      res.status(404).json({ error: '版本不存在' });
      return;
    }
    
    createVersion(card);
    
    const versionTags = JSON.parse(version.tags || '[]');
    const now = getNow();
    const tagsStr = JSON.stringify(versionTags || []);
    
    const stmt = db.prepare(`
      UPDATE cards
      SET title = ?, content = ?, tags = ?, type = ?, updated_at = ?
      WHERE id = ?
    `);
    
    stmt.run(
      version.title || '',
      version.content || '',
      tagsStr,
      card.type,
      now,
      req.params.id
    );
    
    updateReferences(req.params.id, version.content);
    
    const restoredCard = db.getCardById(req.params.id);
    
    res.json({
      message: '版本已恢复',
      card: {
        ...restoredCard,
        is_favorite: Boolean(restoredCard.is_favorite),
        is_pinned: Boolean(restoredCard.is_pinned),
        tags: JSON.parse(restoredCard.tags || '[]')
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 增强搜索 API
app.get('/api/search', (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    const searchTerm = q?.trim();
    
    if (!searchTerm) {
      return res.json({ results: [], total: 0 });
    }
    
    const allCards = db.getAllCards();
    const results = [];
    
    for (const card of allCards) {
      const titleMatch = card.title.toLowerCase().includes(searchTerm.toLowerCase());
      const contentMatch = (card.content || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      if (titleMatch || contentMatch) {
        let score = 0;
        
        if (titleMatch) score += 50;
        if (contentMatch) score += 30;
        
        const exactTitleMatch = card.title.toLowerCase() === searchTerm.toLowerCase();
        if (exactTitleMatch) score += 20;
        
        results.push({
          ...card,
          score,
          title_highlighted: highlightText(card.title, searchTerm),
          snippet: getSearchSnippet(card.content, searchTerm),
          snippet_highlighted: highlightText(getSearchSnippet(card.content, searchTerm), searchTerm)
        });
      }
    }
    
    results.sort((a, b) => b.score - a.score);
    
    const limitedResults = results.slice(0, parseInt(limit));
    
    res.json({
      results: limitedResults,
      total: results.length,
      searchTerm
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 检查卡片标题是否重复 API
app.get('/api/cards/check-title', (req, res) => {
  try {
    const { title, excludeId } = req.query;
    
    if (!title || !title.trim()) {
      return res.json({ 
        hasDuplicate: false, 
        duplicates: [],
        count: 0
      });
    }
    
    const searchTitle = title.trim();
    let cards = db.getAllCards();
    
    if (excludeId) {
      cards = cards.filter(c => c.id !== excludeId);
    }
    
    const duplicates = cards.filter(c => 
      c.title.toLowerCase() === searchTitle.toLowerCase()
    );
    
    res.json({
      hasDuplicate: duplicates.length > 0,
      duplicates: duplicates.map(c => ({
        id: c.id,
        title: c.title,
        type: c.type,
        tags: c.tags || [],
        created_at: c.created_at
      })),
      count: duplicates.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 卡片标题自动补全 API - 增强版，显示更多信息帮助区分
app.get('/api/cards/autocomplete', (req, res) => {
  try {
    const { q, limit = 10 } = req.query;
    const searchTerm = q?.trim().toLowerCase();
    
    let cards = db.getAllCards();
    
    if (searchTerm) {
      cards = cards.filter(c => 
        c.title.toLowerCase().includes(searchTerm)
      );
      
      cards.sort((a, b) => {
        const aStartsWith = a.title.toLowerCase().startsWith(searchTerm);
        const bStartsWith = b.title.toLowerCase().startsWith(searchTerm);
        
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;
        
        const exactMatchA = a.title.toLowerCase() === searchTerm;
        const exactMatchB = b.title.toLowerCase() === searchTerm;
        if (exactMatchA && !exactMatchB) return -1;
        if (!exactMatchA && exactMatchB) return 1;
        
        return a.title.localeCompare(b.title);
      });
    }
    
    const suggestions = cards.slice(0, parseInt(limit)).map(c => ({
      id: c.id,
      title: c.title,
      type: c.type,
      tags: c.tags || [],
      snippet: (c.content || '').substring(0, 60) + ((c.content || '').length > 60 ? '...' : '')
    }));
    
    res.json(suggestions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 数据导入导出 API
app.get('/api/export', (req, res) => {
  try {
    const cards = db.prepare('SELECT * FROM cards').all();
    const relations = db.prepare('SELECT * FROM card_relations').all();
    const references = db.getAllReferences();
    const versions = db.getAllVersions();
    
    const exportData = {
      version: '2.0',
      exported_at: getNow(),
      cards: cards.map(card => ({
        ...card,
        tags: JSON.parse(card.tags || '[]'),
        is_favorite: Boolean(card.is_favorite),
        is_pinned: Boolean(card.is_pinned)
      })),
      relations,
      references,
      versions
    };
    
    res.json(exportData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/import', (req, res) => {
  const { cards, relations, references, versions } = req.body;
  
  if (!cards || !Array.isArray(cards)) {
    res.status(400).json({ error: '导入数据格式错误' });
    return;
  }
  
  try {
    db.prepare('DELETE FROM card_versions').run();
    db.prepare('DELETE FROM card_references').run();
    db.prepare('DELETE FROM card_relations').run();
    db.prepare('DELETE FROM cards').run();
    
    const cardStmt = db.prepare(`
      INSERT INTO cards (id, title, content, tags, type, is_favorite, is_pinned, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    for (const card of cards) {
      const tagsStr = JSON.stringify(card.tags || []);
      cardStmt.run(
        card.id || uuidv4(),
        card.title || '',
        card.content || '',
        tagsStr,
        card.type || 'concept',
        card.is_favorite ? 1 : 0,
        card.is_pinned ? 1 : 0,
        card.created_at || getNow(),
        card.updated_at || getNow()
      );
    }
    
    if (relations && Array.isArray(relations) && relations.length > 0) {
      const relationStmt = db.prepare(`
        INSERT INTO card_relations (id, from_card_id, to_card_id, relation_type, created_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      for (const relation of relations) {
        relationStmt.run(
          relation.id || uuidv4(),
          relation.from_card_id,
          relation.to_card_id,
          relation.relation_type,
          relation.created_at || getNow()
        );
      }
    }
    
    if (references && Array.isArray(references) && references.length > 0) {
      const refStmt = db.prepare(`
        INSERT INTO card_references (id, from_card_id, to_card_id, referenced_title, created_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      for (const ref of references) {
        refStmt.run(
          ref.id || uuidv4(),
          ref.from_card_id,
          ref.to_card_id,
          ref.referenced_title,
          ref.created_at || getNow()
        );
      }
    }
    
    if (versions && Array.isArray(versions) && versions.length > 0) {
      const verStmt = db.prepare(`
        INSERT INTO card_versions (id, card_id, version, title, content, tags, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      
      for (const ver of versions) {
        const tagsStr = JSON.stringify(ver.tags || []);
        verStmt.run(
          ver.id || uuidv4(),
          ver.card_id,
          ver.version,
          ver.title || '',
          ver.content || '',
          tagsStr,
          ver.created_at || getNow()
        );
      }
    }
    
    res.json({ 
      message: '数据导入成功', 
      imported: { 
        cards: cards.length, 
        relations: relations?.length || 0,
        references: references?.length || 0,
        versions: versions?.length || 0
      } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/clear', (req, res) => {
  try {
    db.prepare('DELETE FROM card_versions').run();
    db.prepare('DELETE FROM card_references').run();
    db.prepare('DELETE FROM card_relations').run();
    db.prepare('DELETE FROM cards').run();
    res.json({ message: '数据已清空' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`知识卡片盒系统后端服务运行在 http://localhost:${PORT}`);
});
