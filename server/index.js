const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const getNow = () => new Date().toISOString();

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
    
    res.json({
      id,
      title: title || '',
      content: content || '',
      tags: tags || [],
      type: type || 'concept',
      is_favorite: Boolean(is_favorite),
      is_pinned: Boolean(is_pinned),
      created_at: now,
      updated_at: now
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cards/:id', (req, res) => {
  const { title, content, tags, type, is_favorite, is_pinned } = req.body;
  
  const now = getNow();
  const tagsStr = JSON.stringify(tags || []);
  
  try {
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
    
    res.json({
      id: req.params.id,
      title: title || '',
      content: content || '',
      tags: tags || [],
      type: type || 'concept',
      is_favorite: Boolean(is_favorite),
      is_pinned: Boolean(is_pinned),
      updated_at: now
    });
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

// 数据导入导出 API
app.get('/api/export', (req, res) => {
  try {
    const cards = db.prepare('SELECT * FROM cards').all();
    const relations = db.prepare('SELECT * FROM card_relations').all();
    
    const exportData = {
      version: '1.0',
      exported_at: getNow(),
      cards: cards.map(card => ({
        ...card,
        tags: JSON.parse(card.tags || '[]'),
        is_favorite: Boolean(card.is_favorite),
        is_pinned: Boolean(card.is_pinned)
      })),
      relations
    };
    
    res.json(exportData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/import', (req, res) => {
  const { cards, relations } = req.body;
  
  if (!cards || !Array.isArray(cards)) {
    res.status(400).json({ error: '导入数据格式错误' });
    return;
  }
  
  try {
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
    
    res.json({ message: '数据导入成功', imported: { cards: cards.length, relations: relations?.length || 0 } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/clear', (req, res) => {
  try {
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
