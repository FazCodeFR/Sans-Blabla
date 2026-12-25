import { expect } from 'chai';
import PhraseFilter from '@APF/lib/PhraseFilter';

const filter = (text: string) => PhraseFilter.filter(text).text.trim();

describe('PhraseFilter', function () {
  describe('filter()', function () {
    it('should remove sentences made only of phrases', function () {
      for (const text of [
        'Salut, ça va ?',
        'Ça va, Paul ?',
        'Bnojour Marie,',
        'Bonjour M. Dupont,',
        'Bien cordialement',
      ]) {
        expect(filter(text)).to.equal('');
      }
    });

    it('should only remove the leading phrases', function () {
      expect(filter('Bonjour à tous, la réunion est à 14h.')).to.equal('la réunion est à 14h.');
      expect(filter("Bonjour, j'espère que vous allez bien. Le devis est joint.")).to.equal('Le devis est joint.');
      expect(filter('Voici le fichier. Cordialement,')).to.equal('Voici le fichier.');
    });

    it('should keep sentences that carry information', function () {
      for (const text of [
        'Ça va marcher ?',
        "Le salut de l'âme",
        'Il répond cordialement à tous.',
        'À plus de 10 km.',
        "Il m'a dit bonjour.",
      ]) {
        expect(filter(text)).to.equal(text);
      }
    });

    it('should count hidden words', function () {
      expect(PhraseFilter.filter('Bonjour à tous, la réunion est à 14h.').hiddenWords).to.equal(3);
    });

    it('should be stable when run again', function () {
      const once = PhraseFilter.filter('Salut ! Bonne journée. Le colis est parti.').text;
      expect(PhraseFilter.filter(once).text).to.equal(once);
    });
  });
});
