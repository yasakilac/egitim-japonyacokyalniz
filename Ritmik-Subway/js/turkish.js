/* =========================================================
   Ritmik Subway — Accurate Turkish Number Suffix Engine
   Produces flawless Turkish phrases like:
   "12'den sonra 14'ü toplamalıydın!"
   "15'ten sonra 18'i toplamalıydın!"
   "20'den sonra 25'i toplamalıydın!"
   ========================================================= */
window.SubwayApp = window.SubwayApp || {};

window.SubwayApp.Turkish = (function () {
  const STEP_LABELS = {
    2: "2'şer", 3: "3'er", 4: "4'er", 5: "5'er",
    6: "6'şar", 7: "7'şer", 8: "8'er", 9: "9'ar", 10: "10'ar"
  };

  function stepLabel(n) {
    return STEP_LABELS[n] || `${n}'er`;
  }

  // Last spoken word's phonetic properties for numbers 0..100+
  function getLastWordMeta(num) {
    const n = Math.abs(Math.round(num));
    if (n === 0) return { vowel: 'ı', endsVowel: false, hard: false }; // sıfır
    const ones = n % 10;
    const tens = Math.floor((n % 100) / 10);

    if (ones !== 0) {
      // 1:bir, 2:iki, 3:üç, 4:dört, 5:beş, 6:altı, 7:yedi, 8:sekiz, 9:dokuz
      const map = {
        1: { vowel: 'i', endsVowel: false, hard: false },
        2: { vowel: 'i', endsVowel: true, hard: false },
        3: { vowel: 'ü', endsVowel: false, hard: true },
        4: { vowel: 'ö', endsVowel: false, hard: true },
        5: { vowel: 'e', endsVowel: false, hard: true },
        6: { vowel: 'ı', endsVowel: true, hard: false },
        7: { vowel: 'i', endsVowel: true, hard: false },
        8: { vowel: 'i', endsVowel: false, hard: false },
        9: { vowel: 'u', endsVowel: false, hard: false }
      };
      return map[ones];
    }

    if (n % 100 === 0) {
      // yüz
      return { vowel: 'ü', endsVowel: false, hard: false };
    }

    // 10:on, 20:yirmi, 30:otuz, 40:kırk, 50:elli, 60:altmış, 70:yetmiş, 80:seksen, 90:doksan
    const tensMap = {
      1: { vowel: 'o', endsVowel: false, hard: false },
      2: { vowel: 'i', endsVowel: true, hard: false },
      3: { vowel: 'u', endsVowel: false, hard: false },
      4: { vowel: 'ı', endsVowel: false, hard: true },
      5: { vowel: 'i', endsVowel: true, hard: false },
      6: { vowel: 'ı', endsVowel: false, hard: true },
      7: { vowel: 'i', endsVowel: false, hard: true },
      8: { vowel: 'e', endsVowel: false, hard: false },
      9: { vowel: 'a', endsVowel: false, hard: false }
    };
    return tensMap[tens] || { vowel: 'a', endsVowel: false, hard: false };
  }

  // Ablative (-den / -dan / -ten / -tan): 12 -> 12'den, 15 -> 15'ten, 10 -> 10'dan
  function withDen(num) {
    const m = getLastWordMeta(num);
    const front = ['e', 'i', 'ö', 'ü'].includes(m.vowel);
    const cons = m.hard ? 't' : 'd';
    const v = front ? 'e' : 'a';
    return `${num}'${cons}${v}n`;
  }

  // Accusative (-i / -ı / -u / -ü / -yi / -yı): 14 -> 14'ü, 12 -> 12'yi, 18 -> 18'i
  function withAcc(num) {
    const m = getLastWordMeta(num);
    let suf = 'i';
    if (m.vowel === 'a' || m.vowel === 'ı') suf = 'ı';
    else if (m.vowel === 'e' || m.vowel === 'i') suf = 'i';
    else if (m.vowel === 'o' || m.vowel === 'u') suf = 'u';
    else if (m.vowel === 'ö' || m.vowel === 'ü') suf = 'ü';
    const buf = m.endsVowel ? 'y' : '';
    return `${num}'${buf}${suf}`;
  }

  function buildMistakeMessage(prevCollected, expectedNum, hitNum, reason) {
    const base =
      prevCollected !== null && prevCollected !== undefined
        ? `${withDen(prevCollected)} sonra ${withAcc(expectedNum)} toplamalıydın!`
        : `İlk olarak ${withAcc(expectedNum)} toplamalıydın!`;

    let detail = '';
    if (reason === 'wrong_number' && hitNum !== null && hitNum !== undefined) {
      detail = `Yolda yanlışlıkla ${hitNum} sayısına çarptın.`;
    } else if (reason === 'train') {
      detail = `Metro treninden kaçamadın!`;
    } else if (reason === 'barrier') {
      detail = `Bariyerin üstünden zıplamalıydın!`;
    }
    return { headline: base, detail };
  }

  return {
    stepLabel,
    withDen,
    withAcc,
    buildMistakeMessage
  };
})();
