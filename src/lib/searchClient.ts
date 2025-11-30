

'use client';

class SearchClient {
  private worker: Worker | null = null;
  private isIndexing = false;
  private pendingSearch: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.worker = new Worker('/search-worker.js');
      this.worker.onmessage = (e) => {
        if (e.data.type === 'indexCreated') {
          this.isIndexing = false;
          if (this.pendingSearch) {
            this.search(this.pendingSearch);
            this.pendingSearch = null;
          }
        }
      };
    }
  }

  createIndex(documents: any[]) {
    if (this.worker) {
      this.isIndexing = true;
      this.worker.postMessage({ type: 'createIndex', payload: documents });
    }
  }

  search(query: string) {
    if (this.worker) {
      if (this.isIndexing) {
        this.pendingSearch = query;
        return;
      }
      this.worker.postMessage({ type: 'search', payload: query });
    }
  }

  autocomplete(query: string) {
    if (this.worker) {
      if (this.isIndexing) {
        return;
      }
      this.worker.postMessage({ type: 'autocomplete', payload: { query, limit: 5 } });
    }
  }

  onMessage(callback: (e: MessageEvent) => void) {
    if (this.worker) {
      this.worker.addEventListener('message', callback);
    }
  }

  offMessage(callback: (e: MessageEvent) => void) {
    if (this.worker) {
      this.worker.removeEventListener('message', callback);
    }
  }
}

// Export a singleton instance of the search client
export const searchClient = new SearchClient();
