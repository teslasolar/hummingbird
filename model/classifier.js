/**
 * VocalizationClassifier — Rule-based + learned classifier
 * Classifies hummingbird vocalizations from feature vectors
 *
 * Phase 1: Rule-based classification from vocab.json
 * Future: ONNX Runtime Web for neural classification
 */
class VocalizationClassifier {
  constructor() {
    this.loader = new ModelLoader();
    this.ready = false;
    this.learnedWeights = {};   // Adjusted weights from user feedback
    this.classificationCount = 0;
  }

  async load() {
    const data = await this.loader.load();
    this.rules = data.vocab.classification_rules;
    this.signatures = data.vocab.species_signatures;
    this.speciesList = data.species.species;

    // Load learned weights from IndexedDB if available
    await this.loadLearnedWeights();

    this.ready = true;
  }

  /**
   * Classify a feature vector
   * @param {object} features - Feature vector from FeatureExtractor
   * @returns {object} { category, confidence, species, pattern, frequency }
   */
  classify(features) {
    if (!this.ready) return null;

    const scores = {};
    for (const rule of this.rules) {
      scores[rule.category] = this.scoreRule(rule, features);
    }

    // Apply learned weight adjustments
    for (const [cat, weight] of Object.entries(this.learnedWeights)) {
      if (scores[cat] !== undefined) {
        scores[cat] *= weight;
      }
    }

    // Find best category
    let bestCategory = 'unknown';
    let bestScore = 0.3; // Minimum threshold

    for (const [cat, score] of Object.entries(scores)) {
      if (score > bestScore) {
        bestScore = score;
        bestCategory = cat;
      }
    }

    // Species identification
    const species = this.identifySpecies(features);

    this.classificationCount++;

    return {
      category: bestCategory,
      confidence: Math.min(bestScore, 1.0),
      species: species,
      pattern: features.pattern,
      frequency: features.fundamental_freq,
      scores: scores,
      timestamp: features.timestamp
    };
  }

  /** Score a single classification rule against features */
  scoreRule(rule, features) {
    const conditions = rule.conditions;
    let matches = 0;
    let total = 0;

    if (conditions.pattern) {
      total++;
      if (conditions.pattern.includes(features.pattern)) matches++;
    }

    if (conditions.syllable_count_min !== undefined) {
      total++;
      if (features.syllable_count >= conditions.syllable_count_min) matches++;
    }

    if (conditions.syllable_count_max !== undefined) {
      total++;
      if (features.syllable_count <= conditions.syllable_count_max) matches++;
    }

    if (conditions.energy_min !== undefined) {
      total++;
      if (features.energy >= conditions.energy_min) matches++;
    }

    if (conditions.energy_max !== undefined) {
      total++;
      if (features.energy <= conditions.energy_max) matches++;
    }

    if (conditions.duration_ms_min !== undefined) {
      total++;
      if (features.duration_ms >= conditions.duration_ms_min) matches++;
    }

    if (conditions.duration_ms_max !== undefined) {
      total++;
      if (features.duration_ms <= conditions.duration_ms_max) matches++;
    }

    if (conditions.freq_min !== undefined) {
      total++;
      if (features.fundamental_freq >= conditions.freq_min) matches++;
    }

    if (conditions.spectral_bandwidth_min !== undefined) {
      total++;
      if (features.spectral_bandwidth >= conditions.spectral_bandwidth_min) matches++;
    }

    if (total === 0) return 0;
    return (matches / total) * rule.weight;
  }

  /** Identify species based on frequency signature matching */
  identifySpecies(features) {
    let bestSpecies = null;
    let bestFit = Infinity;

    for (const [id, sig] of Object.entries(this.signatures)) {
      const freqDist = Math.abs(features.fundamental_freq - sig.freq_center);

      if (freqDist <= sig.freq_spread) {
        const fit = freqDist / sig.freq_spread;
        if (fit < bestFit) {
          bestFit = fit;
          bestSpecies = id;
        }
      }
    }

    if (bestSpecies) {
      const species = this.speciesList.find(s => s.id === bestSpecies);
      return species ? species.name : bestSpecies;
    }

    return null;
  }

  /** Update weights based on user correction */
  userCorrection(actualCategory, classifiedCategory) {
    // Reduce weight of incorrect classification
    if (!this.learnedWeights[classifiedCategory]) {
      this.learnedWeights[classifiedCategory] = 1.0;
    }
    this.learnedWeights[classifiedCategory] *= 0.95;

    // Increase weight of correct classification
    if (!this.learnedWeights[actualCategory]) {
      this.learnedWeights[actualCategory] = 1.0;
    }
    this.learnedWeights[actualCategory] *= 1.05;

    this.saveLearnedWeights();
  }

  async loadLearnedWeights() {
    try {
      const db = await this.openDB();
      const tx = db.transaction('weights', 'readonly');
      const store = tx.objectStore('weights');
      const result = await this.dbGet(store, 'learned_weights');
      if (result) {
        this.learnedWeights = result.data;
      }
    } catch {
      // No saved weights yet
    }
  }

  async saveLearnedWeights() {
    try {
      const db = await this.openDB();
      const tx = db.transaction('weights', 'readwrite');
      const store = tx.objectStore('weights');
      store.put({ id: 'learned_weights', data: this.learnedWeights });
    } catch (err) {
      console.error('Failed to save weights:', err);
    }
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

  dbGet(store, key) {
    return new Promise((resolve) => {
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  getModelSize() {
    const baseSize = 50;
    const reductions = Object.keys(this.learnedWeights).length;
    const compactedSize = Math.max(5, baseSize - reductions * 2);
    return compactedSize + ' KB (rule-based)';
  }
}
