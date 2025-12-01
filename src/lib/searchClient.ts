'use client';

class SearchClient {
  private worker: Worker | null = null;
  private messageListeners: ((e: MessageEvent) => void)[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.worker = new Worker('/search-worker.js');
      this.worker.onmessage = (e) => {
        this.messageListeners.forEach(listener => listener(e));
      };
    }
  }
  
  private postMessage(message: any) {
    if (this.worker) {
      this.worker.postMessage(message);
    }
  }

  createIndex(documents: any[]) {
    this.postMessage({ type: 'createIndex', payload: documents });
  }

  search(query: string) {
    this.postMessage({ type: 'search', payload: query });
  }

  autocomplete(query: string) {
    this.postMessage({ type: 'autocomplete', payload: { query, limit: 5 } });
  }

  onMessage(callback: (e: MessageEvent) => void) {
    if (!this.messageListeners.includes(callback)) {
      this.messageListeners.push(callback);
    }
  }

  offMessage(callback: (e: MessageEvent) => void) {
    const index = this.messageListeners.indexOf(callback);
    if (index > -1) {
      this.messageListeners.splice(index, 1);
    }
  }
}

// Export a singleton instance of the search client
export const searchClient = new SearchClient();
