/**
 * ModelLoader — Initializes the vocalization classifier
 * Loads base vocabulary and species data
 * Future: ONNX Runtime Web for neural classifier
 */
class ModelLoader {
  constructor() {
    this.vocab = null;
    this.species = null;
    this.syllables = null;
    this.loaded = false;
  }

  async load() {
    try {
      const [vocabRes, speciesRes, syllablesRes] = await Promise.all([
        fetch('model/vocab.json'),
        fetch('data/species.json'),
        fetch('data/syllables.json')
      ]);

      this.vocab = await vocabRes.json();
      this.species = await speciesRes.json();
      this.syllables = await syllablesRes.json();
      this.loaded = true;

      return {
        vocab: this.vocab,
        species: this.species,
        syllables: this.syllables
      };
    } catch (err) {
      console.error('ModelLoader: Failed to load data:', err);
      throw err;
    }
  }

  isLoaded() {
    return this.loaded;
  }

  getCategories() {
    return this.vocab ? this.vocab.categories : [];
  }

  getSpecies() {
    return this.species ? this.species.species : [];
  }

  getSyllableTypes() {
    return this.syllables ? this.syllables.syllable_types : [];
  }

  getClassificationRules() {
    return this.vocab ? this.vocab.classification_rules : [];
  }

  getSpeciesSignatures() {
    return this.vocab ? this.vocab.species_signatures : {};
  }
}
