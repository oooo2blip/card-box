const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, 'data.json');

const defaultData = {
  cards: [],
  card_relations: [],
  card_references: [],
  card_versions: []
};

function loadData() {
  try {
    if (fs.existsSync(dataPath)) {
      const content = fs.readFileSync(dataPath, 'utf8');
      const data = JSON.parse(content);
      if (!data.card_references) data.card_references = [];
      if (!data.card_versions) data.card_versions = [];
      return data;
    }
  } catch (err) {
    console.error('加载数据失败:', err);
  }
  return { ...defaultData };
}

function saveData(data) {
  try {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('保存数据失败:', err);
    throw err;
  }
}

class Database {
  constructor() {
    this.data = loadData();
  }

  prepare(sql) {
    const self = this;
    
    return {
      all(...params) {
        return self.executeQuery(sql, params, 'all');
      },
      get(...params) {
        return self.executeQuery(sql, params, 'get');
      },
      run(...params) {
        return self.executeUpdate(sql, params);
      }
    };
  }

  executeQuery(sql, params, mode) {
    if (sql.trim().startsWith('SELECT')) {
      return this.querySelect(sql, params, mode);
    }
    return [];
  }

  querySelect(sql, params, mode) {
    const sqlLower = sql.toLowerCase();
    
    if (sqlLower.includes('from cards')) {
      let results = [...this.data.cards];
      
      if (sqlLower.includes('where')) {
        const whereMatch = sql.match(/where\s+(.*?)(?:order by|$)/i);
        if (whereMatch) {
          const conditions = whereMatch[1];
          const paramIndex = { value: 0 };
          
          if (conditions.includes('title like') || conditions.includes('content like')) {
            const searchTerm = params[paramIndex.value++] || '';
            if (searchTerm) {
              const term = searchTerm.replace(/%/g, '').toLowerCase();
              results = results.filter(card => 
                card.title.toLowerCase().includes(term) || 
                (card.content && card.content.toLowerCase().includes(term))
              );
            }
          }
          
          if (conditions.includes('tags like')) {
            const tagsParam = params[paramIndex.value];
            if (tagsParam && typeof tagsParam === 'string') {
              const tag = tagsParam.replace(/%"|"%/g, '');
              results = results.filter(card => 
                card.tags && card.tags.includes(tag)
              );
            }
          }
          
          if (conditions.includes('type =')) {
            const typeIndex = params.findIndex((p, i) => 
              ['concept', 'idea', 'question', 'conclusion'].includes(p)
            );
            if (typeIndex !== -1) {
              const type = params[typeIndex];
              results = results.filter(card => card.type === type);
            }
          }
          
          if (conditions.includes('is_favorite =')) {
            const favIndex = sqlLower.indexOf('is_favorite');
            const isTrue = sql.slice(favIndex).includes('= 1') || sql.slice(favIndex).includes('= ?') && params.some(p => p === 1);
            if (params.includes(1) || params.includes(0)) {
              const favValue = params.includes(1) ? 1 : 0;
              results = results.filter(card => card.is_favorite === (favValue === 1));
            }
          }
          
          if (conditions.includes('is_pinned =')) {
            if (params.includes(1) || params.includes(0)) {
              const pinValue = params.includes(1) ? 1 : 0;
              results = results.filter(card => card.is_pinned === (pinValue === 1));
            }
          }
          
          if (conditions.includes('id =')) {
            const idParam = params.find(p => typeof p === 'string' && p.length > 10);
            if (idParam) {
              results = results.filter(card => card.id === idParam);
            }
          }
        }
      }
      
      if (sqlLower.includes('order by')) {
        const orderMatch = sql.match(/order by\s+(.*)$/i);
        if (orderMatch) {
          const orderBy = orderMatch[1].toLowerCase();
          
          if (orderBy.includes('is_pinned desc')) {
            results.sort((a, b) => {
              if (a.is_pinned !== b.is_pinned) {
                return b.is_pinned ? 1 : -1;
              }
              if (a.is_favorite !== b.is_favorite) {
                return b.is_favorite ? 1 : -1;
              }
              return new Date(b.created_at) - new Date(a.created_at);
            });
          }
        }
      }
      
      if (mode === 'get') {
        return results[0] || undefined;
      }
      
      return results.map(card => ({
        ...card,
        is_favorite: card.is_favorite ? 1 : 0,
        is_pinned: card.is_pinned ? 1 : 0,
        tags: JSON.stringify(card.tags || [])
      }));
    }
    
    if (sqlLower.includes('from card_relations')) {
      let results = [...this.data.card_relations];
      
      if (sqlLower.includes('where')) {
        if (params.length > 0) {
          const cardId = params[0];
          results = results.filter(rel => 
            rel.from_card_id === cardId || rel.to_card_id === cardId
          );
        }
      }
      
      if (mode === 'get') {
        return results[0] || undefined;
      }
      
      return results;
    }
    
    if (sqlLower.includes('from card_references')) {
      let results = [...this.data.card_references];
      
      if (sqlLower.includes('where')) {
        if (sqlLower.includes('from_card_id =')) {
          const cardId = params.find(p => typeof p === 'string' && p.length > 10);
          if (cardId) {
            results = results.filter(ref => ref.from_card_id === cardId);
          }
        }
        if (sqlLower.includes('to_card_id =')) {
          const cardId = params.find(p => typeof p === 'string' && p.length > 10);
          if (cardId) {
            results = results.filter(ref => ref.to_card_id === cardId);
          }
        }
      }
      
      if (mode === 'get') {
        return results[0] || undefined;
      }
      
      return results;
    }
    
    if (sqlLower.includes('from card_versions')) {
      let results = [...this.data.card_versions];
      
      if (sqlLower.includes('where')) {
        if (sqlLower.includes('card_id =')) {
          const cardId = params.find(p => typeof p === 'string' && p.length > 10);
          if (cardId) {
            results = results.filter(ver => ver.card_id === cardId);
          }
        }
      }
      
      results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      if (mode === 'get') {
        return results[0] || undefined;
      }
      
      return results.map(ver => ({
        ...ver,
        tags: JSON.stringify(ver.tags || [])
      }));
    }
    
    return mode === 'get' ? undefined : [];
  }

  executeUpdate(sql, params) {
    const sqlLower = sql.toLowerCase();
    let result = { changes: 0, lastInsertRowid: null };

    if (sqlLower.startsWith('insert into')) {
      if (sqlLower.includes('into cards')) {
        const id = params[0];
        const newCard = {
          id: id,
          title: params[1] || '',
          content: params[2] || '',
          tags: JSON.parse(params[3] || '[]'),
          type: params[4] || 'concept',
          is_favorite: params[5] === 1,
          is_pinned: params[6] === 1,
          created_at: params[7],
          updated_at: params[8]
        };
        
        this.data.cards.push(newCard);
        saveData(this.data);
        result.changes = 1;
        result.lastInsertRowid = id;
      }
      
      if (sqlLower.includes('into card_relations')) {
        const id = params[0];
        const newRelation = {
          id: id,
          from_card_id: params[1],
          to_card_id: params[2],
          relation_type: params[3],
          created_at: params[4]
        };
        
        this.data.card_relations.push(newRelation);
        saveData(this.data);
        result.changes = 1;
        result.lastInsertRowid = id;
      }
      
      if (sqlLower.includes('into card_references')) {
        const id = params[0];
        const newReference = {
          id: id,
          from_card_id: params[1],
          to_card_id: params[2],
          referenced_title: params[3] || '',
          created_at: params[4]
        };
        
        const exists = this.data.card_references.some(
          r => r.from_card_id === newReference.from_card_id && r.to_card_id === newReference.to_card_id
        );
        
        if (!exists) {
          this.data.card_references.push(newReference);
          saveData(this.data);
          result.changes = 1;
          result.lastInsertRowid = id;
        }
      }
      
      if (sqlLower.includes('into card_versions')) {
        const id = params[0];
        const newVersion = {
          id: id,
          card_id: params[1],
          version: params[2],
          title: params[3] || '',
          content: params[4] || '',
          tags: JSON.parse(params[5] || '[]'),
          created_at: params[6]
        };
        
        this.data.card_versions.push(newVersion);
        saveData(this.data);
        result.changes = 1;
        result.lastInsertRowid = id;
      }
    }

    if (sqlLower.startsWith('update')) {
      if (sqlLower.includes('cards')) {
        const idIndex = params.length - 1;
        const cardId = params[idIndex];
        const cardIndex = this.data.cards.findIndex(c => c.id === cardId);
        
        if (cardIndex !== -1) {
          this.data.cards[cardIndex] = {
            ...this.data.cards[cardIndex],
            title: params[0] || '',
            content: params[1] || '',
            tags: JSON.parse(params[2] || '[]'),
            type: params[3] || 'concept',
            is_favorite: params[4] === 1,
            is_pinned: params[5] === 1,
            updated_at: params[6]
          };
          saveData(this.data);
          result.changes = 1;
        }
      }
    }

    if (sqlLower.startsWith('delete from')) {
      if (sqlLower.includes('cards')) {
        const cardId = params[0];
        const initialLength = this.data.cards.length;
        this.data.cards = this.data.cards.filter(c => c.id !== cardId);
        result.changes = initialLength - this.data.cards.length;
        
        this.data.card_relations = this.data.card_relations.filter(
          r => r.from_card_id !== cardId && r.to_card_id !== cardId
        );
        
        this.data.card_references = this.data.card_references.filter(
          r => r.from_card_id !== cardId && r.to_card_id !== cardId
        );
        
        this.data.card_versions = this.data.card_versions.filter(
          v => v.card_id !== cardId
        );
        
        if (result.changes > 0) {
          saveData(this.data);
        }
      }
      
      if (sqlLower.includes('card_relations')) {
        if (sqlLower.includes('where from_card_id') || sqlLower.includes('where to_card_id')) {
          const cardId = params[0];
          const initialLength = this.data.card_relations.length;
          this.data.card_relations = this.data.card_relations.filter(
            r => r.from_card_id !== cardId && r.to_card_id !== cardId
          );
          result.changes = initialLength - this.data.card_relations.length;
        } else {
          const relId = params[0];
          const initialLength = this.data.card_relations.length;
          this.data.card_relations = this.data.card_relations.filter(r => r.id !== relId);
          result.changes = initialLength - this.data.card_relations.length;
        }
        
        if (result.changes > 0) {
          saveData(this.data);
        }
      }
      
      if (sqlLower.includes('card_references')) {
        if (sqlLower.includes('where from_card_id')) {
          const cardId = params[0];
          const initialLength = this.data.card_references.length;
          this.data.card_references = this.data.card_references.filter(
            r => r.from_card_id !== cardId
          );
          result.changes = initialLength - this.data.card_references.length;
        } else {
          const refId = params[0];
          const initialLength = this.data.card_references.length;
          this.data.card_references = this.data.card_references.filter(r => r.id !== refId);
          result.changes = initialLength - this.data.card_references.length;
        }
        
        if (result.changes > 0) {
          saveData(this.data);
        }
      }
      
      if (sqlLower.includes('card_versions')) {
        if (sqlLower.includes('where card_id')) {
          const cardId = params[0];
          const initialLength = this.data.card_versions.length;
          this.data.card_versions = this.data.card_versions.filter(
            v => v.card_id !== cardId
          );
          result.changes = initialLength - this.data.card_versions.length;
        } else {
          const verId = params[0];
          const initialLength = this.data.card_versions.length;
          this.data.card_versions = this.data.card_versions.filter(v => v.id !== verId);
          result.changes = initialLength - this.data.card_versions.length;
        }
        
        if (result.changes > 0) {
          saveData(this.data);
        }
      }
    }

    if (sqlLower === 'delete from card_relations' || 
        sqlLower === 'delete from cards' ||
        sqlLower === 'delete from card_references' ||
        sqlLower === 'delete from card_versions') {
      if (sqlLower === 'delete from card_relations') {
        result.changes = this.data.card_relations.length;
        this.data.card_relations = [];
      }
      if (sqlLower === 'delete from cards') {
        result.changes = this.data.cards.length;
        this.data.cards = [];
        this.data.card_relations = [];
        this.data.card_references = [];
        this.data.card_versions = [];
      }
      if (sqlLower === 'delete from card_references') {
        result.changes = this.data.card_references.length;
        this.data.card_references = [];
      }
      if (sqlLower === 'delete from card_versions') {
        result.changes = this.data.card_versions.length;
        this.data.card_versions = [];
      }
      saveData(this.data);
    }

    return result;
  }

  exec(sql) {
    sql.split(';').forEach(statement => {
      const trimmed = statement.trim();
      if (trimmed) {
        try {
          this.executeUpdate(trimmed, []);
        } catch (e) {
        }
      }
    });
  }

  getAllCards() {
    return this.data.cards;
  }

  getAllReferences() {
    return this.data.card_references;
  }

  getAllVersions() {
    return this.data.card_versions;
  }

  getCardById(cardId) {
    return this.data.cards.find(c => c.id === cardId);
  }

  getCardByTitle(title) {
    return this.data.cards.find(c => c.title === title);
  }

  getBacklinks(cardId) {
    return this.data.card_references.filter(ref => ref.to_card_id === cardId);
  }

  getForwardLinks(cardId) {
    return this.data.card_references.filter(ref => ref.from_card_id === cardId);
  }

  getVersions(cardId) {
    return this.data.card_versions
      .filter(v => v.card_id === cardId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  getVersion(versionId) {
    return this.data.card_versions.find(v => v.id === versionId);
  }
}

const db = new Database();
module.exports = db;
