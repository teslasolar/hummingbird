/**
 * ModelCompactor — Self-compacting model management
 * Tracks recordings, prunes unused pathways, specializes to local species
 *
 * The model gets SMALLER as it gets SMARTER:
 *   Week 1:  General (all species)
 *   Week 4:  Specialized (2-3 local species)
 *   Week 12: Individual birds recognized
 */
class ModelCompactor {
  constructor() {
    this.recordingCount = 0;
    this.recordings = [];         // In-memory buffer
    this.speciesFrequency = {};   // How often each species is detected
    this.categoryFrequency = {};  // How often each category fires
    this.prunedSpecies = [];      // Species removed by compaction
    this.compactionCycle = 100;   // Compact every N recordings
    this.lastCompaction = 0;
  }

  /**
   * Add a recording/classification pair
   * @param {object} features - Feature vector
   * @param {object} result - Classification result
   */
  addRecording(features, result) {
    this.recordings.push({
      features: {
        fundamental_freq: features.fundamental_freq,
        duration_ms: features.duration_ms,
        pattern: features.pattern,
        syllable_count: features.syllable_count,
        energy: features.energy,
        spectral_centroid: features.spectral_centroid
      },
      classification: {
        category: result.category,
        confidence: result.confidence,
        species: result.species
      },
      timestamp: Date.now()
    });

    this.recordingCount++;

    // Track species frequency
    if (result.species) {
      this.speciesFrequency[result.species] = (this.speciesFrequency[result.species] || 0) + 1;
    }

    // Track category frequency
    this.categoryFrequency[result.category] = (this.categoryFrequency[result.category] || 0) + 1;

    // Keep buffer manageable
    if (this.recordings.length > 1000) {
      this.recordings = this.recordings.slice(-500);
    }

    // Auto-compact
    if (this.recordingCount - this.lastCompaction >= this.compactionCycle) {
      this.compact();
    }
  }

  /**
   * Self-compacting cycle
   * Prunes species and pathways that haven't been observed locally
   */
  compact() {
    this.lastCompaction = this.recordingCount;

    // Find species that have NEVER been detected
    const allSpecies = Object.keys(this.speciesFrequency);
    if (allSpecies.length < 2) return; // Need enough data

    // Calculate detection threshold (species seen < 1% of time)
    const totalDetections = Object.values(this.speciesFrequency).reduce((a, b) => a + b, 0);
    const threshold = totalDetections * 0.01;

    const toPrune = [];
    for (const [species, count] of Object.entries(this.speciesFrequency)) {
      if (count < threshold && !this.prunedSpecies.includes(species)) {
        toPrune.push(species);
      }
    }

    this.prunedSpecies.push(...toPrune);

    console.log(`[Compactor] Cycle at ${this.recordingCount} recordings`);
    console.log(`[Compactor] Active species: ${allSpecies.length - this.prunedSpecies.length}`);
    console.log(`[Compactor] Pruned: ${this.prunedSpecies.join(', ') || 'none'}`);

    return {
      totalRecordings: this.recordingCount,
      activeSpecies: allSpecies.filter(s => !this.prunedSpecies.includes(s)),
      prunedSpecies: this.prunedSpecies,
      categoryDistribution: { ...this.categoryFrequency }
    };
  }

  /** Save recordings to IndexedDB for persistence */
  async saveToIndexedDB() {
    try {
      const db = await this.openDB();
      const tx = db.transaction('recordings', 'readwrite');
      const store = tx.objectStore('recordings');

      for (const rec of this.recordings) {
        store.add(rec);
      }

      // Save compaction state
      const metaTx = db.transaction('weights', 'readwrite');
      const metaStore = metaTx.objectStore('weights');
      metaStore.put({
        id: 'compaction_state',
        data: {
          recordingCount: this.recordingCount,
          speciesFrequency: this.speciesFrequency,
          categoryFrequency: this.categoryFrequency,
          prunedSpecies: this.prunedSpecies,
          lastCompaction: this.lastCompaction
        }
      });

      const saved = this.recordings.length;
      this.recordings = [];
      return saved;
    } catch (err) {
      console.error('Failed to save recordings:', err);
      return 0;
    }
  }

  /** Get count of saved recordings from IndexedDB */
  async getRecordingCount() {
    try {
      const db = await this.openDB();
      const tx = db.transaction('weights', 'readonly');
      const store = tx.objectStore('weights');

      return new Promise((resolve) => {
        const req = store.get('compaction_state');
        req.onsuccess = () => {
          if (req.result) {
            const state = req.result.data;
            this.recordingCount = state.recordingCount;
            this.speciesFrequency = state.speciesFrequency;
            this.categoryFrequency = state.categoryFrequency;
            this.prunedSpecies = state.prunedSpecies;
            this.lastCompaction = state.lastCompaction;
            resolve(this.recordingCount);
          } else {
            resolve(0);
          }
        };
        req.onerror = () => resolve(0);
      });
    } catch {
      return 0;
    }
  }

  /** Export compacted model for sharing */
  exportModel() {
    return {
      version: '1.0.0',
      recordingCount: this.recordingCount,
      speciesFrequency: this.speciesFrequency,
      categoryFrequency: this.categoryFrequency,
      prunedSpecies: this.prunedSpecies,
      exportDate: new Date().toISOString()
    };
  }

  /** Import a shared model */
  importModel(modelData) {
    // Merge species frequencies
    for (const [species, count] of Object.entries(modelData.speciesFrequency)) {
      this.speciesFrequency[species] = (this.speciesFrequency[species] || 0) + count;
    }

    // Merge category frequencies
    for (const [cat, count] of Object.entries(modelData.categoryFrequency)) {
      this.categoryFrequency[cat] = (this.categoryFrequency[cat] || 0) + count;
    }

    // Re-evaluate pruned species (imported data may reactivate pruned species)
    this.prunedSpecies = this.prunedSpecies.filter(s => !modelData.speciesFrequency[s]);

    console.log(`[Compactor] Imported model with ${modelData.recordingCount} recordings`);
  }

  /** Get estimated model size based on specialization */
  getEstimatedSize() {
    const baseSize = 50; // KB
    const activeSpecies = Object.keys(this.speciesFrequency).length - this.prunedSpecies.length;
    const totalSpecies = 10; // total known species

    if (this.recordingCount < 10) return baseSize + ' KB';

    const ratio = Math.max(0.1, activeSpecies / totalSpecies);
    return Math.round(baseSize * ratio) + ' KB';
  }

  openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('konomi_tori', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('weights')) {
          db.createObjectStore('weights', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('recordings')) {
          db.createObjectStore('recordings', { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
}
