
// A simple tokenizer that splits text into words, lowercases them, and removes punctuation.
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .match(/\b(\w+)\b/g) || [];
}

// In-memory store for the search index
let invertedIndex = {};
let documentStore = {};

function createIndex(documents) {
  invertedIndex = {};
  documentStore = {};

  documents.forEach(doc => {
    const docId = doc.id;
    documentStore[docId] = {
      name: doc.name,
      slug: doc.slug,
      image: doc.images?.[0] || { url: 'https://placehold.co/800x600' },
    };

    const tokens = tokenize(doc.name);
    tokens.forEach(token => {
      if (!invertedIndex[token]) {
        invertedIndex[token] = [];
      }
      if (!invertedIndex[token].includes(docId)) {
        invertedIndex[token].push(docId);
      }
    });
  });
}

function searchIndex(query) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  // Find document IDs that match all query tokens
  let matchingDocs = invertedIndex[queryTokens[0]] || [];

  for (let i = 1; i < queryTokens.length; i++) {
    const token = queryTokens[i];
    const docsForToken = invertedIndex[token] || [];
    matchingDocs = matchingDocs.filter(id => docsForToken.includes(id));
  }

  // Retrieve the full documents from the document store
  return matchingDocs.map(id => ({ id, ...documentStore[id] }));
}

self.onmessage = function (e) {
  const { type, payload } = e.data;

  switch (type) {
    case 'createIndex':
      createIndex(payload);
      self.postMessage({ type: 'indexCreated' });
      break;
    case 'search':
      const results = searchIndex(payload);
      self.postMessage({ type: 'searchResults', payload: results });
      break;
    default:
      console.error('Unknown message type in search worker:', type);
  }
};
