/**
 * SentiVibe — Sentiment Analysis Engine
 * Keyword-based multilingual (EN + ID) sentiment scoring
 */

const SentimentEngine = (() => {

  // ── LEXICONS ──────────────────────────────────────────────────────────────
  const POSITIVE_WORDS = new Set([
    // English
    'good','great','excellent','amazing','awesome','fantastic','wonderful',
    'love','like','best','perfect','beautiful','brilliant','outstanding',
    'superb','nice','happy','joy','excited','impressive','incredible',
    'magnificent','marvelous','fabulous','lovely','charming','delightful',
    'pleasure','thanks','thank','helpful','useful','clear','informative',
    'inspiring','motivated','recommend','easy','simple','fun','entertaining',
    'interesting','creative','innovative','clean','quality','worth','enjoy',
    'smooth','fast','efficient','accurate','right','correct','agree','yes',
    'absolutely','definitely','certainly','obviously','sure','cool','wow',
    // Indonesian
    'bagus','terima kasih','baik','luar biasa','keren','mantap','hebat','suka','cinta',
    'terbaik','sempurna','indah','brilian','menakjubkan','fantastis',
    'menarik','seru','asyik','enak','senang','bangga','terima kasih',
    'membantu','bermanfaat','jelas','mudah','efisien','informatif',
    'inspiratif','kreatif','inovatif','berhasil','sukses','memuaskan',
    'setuju','benar','tepat','akurat','niat','rajin','pintar','cerdas'
  ]);

  const NEGATIVE_WORDS = new Set([
    // English
    'bad','terrible','awful','horrible','worst','hate','dislike','ugly',
    'boring','stupid','dumb','useless','waste','garbage','trash','poor',
    'disappointing','disappoint','failed','fail','problem','issue','wrong',
    'incorrect','broken','crash','bug','error','slow','lag','frustrating',
    'frustrated','annoying','annoyed','angry','mad','rage','sad','unhappy',
    'upset','worst','never','not','no','cant','cannot','stop','quit',
    'scam','fake','fraud','lie','misleading','clickbait','spam','report',
    'dislike','skip','unsubscribe','unfollow','overrated','mediocre',
    // Indonesian
    'buruk','jelek','hancur','sampah','parah','gagal','bodoh','tolol',
    'benci','tidak suka','membosankan','lambat','lemot','error','rusak',
    'kecewa','mengecewakan','marah','sedih','kesal','jengkel','menyebalkan',
    'bohong','palsu','penipuan','hoax','spam','tidak berguna','sia-sia',
    'males','malas','ribet','susah','sulit','masalah','kendala','salah'
  ]);

  const INTENSIFIERS = new Set([
    'very','really','so','extremely','super','absolutely','totally','completely',
    'highly','quite','too','incredibly','amazingly','remarkably','exceptionally',
    'sangat','banget','sekali','betul','amat','sungguh','benar-benar','terlalu'
  ]);

  const NEGATIONS = new Set([
    'not','no','never','dont','dont','cannot','cant','wont','wouldnt',
    'shouldnt','isnt','wasnt','arent','werent','havent','hasnt','hadnt',
    'tidak','nggak','enggak','bukan','belum','jangan','tak','tiada'
  ]);

  // ── CORE ANALYSER ─────────────────────────────────────────────────────────
  function tokenize(text) {
    return text.toLowerCase()
      .replace(/[^\w\s']/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  function analyze(text) {
    if (!text || !text.trim()) return null;

    const tokens = tokenize(text);
    let posScore = 0;
    let negScore = 0;
    const foundPos = [];
    const foundNeg = [];

    for (let i = 0; i < tokens.length; i++) {
      const word = tokens[i];
      const prevWord = tokens[i - 1] || '';
      const prevPrevWord = tokens[i - 2] || '';
      const hasNegation = NEGATIONS.has(prevWord) || NEGATIONS.has(prevPrevWord);
      const multiplier = INTENSIFIERS.has(prevWord) ? 1.6 : 1;

      if (POSITIVE_WORDS.has(word)) {
        if (hasNegation) {
          negScore += 1 * multiplier;
          foundNeg.push(word);
        } else {
          posScore += 1 * multiplier;
          foundPos.push(word);
        }
      } else if (NEGATIVE_WORDS.has(word)) {
        if (hasNegation) {
          posScore += 0.5 * multiplier;
          foundPos.push(word);
        } else {
          negScore += 1 * multiplier;
          foundNeg.push(word);
        }
      }
    }

    const total = posScore + negScore;
    const posRatio = total > 0 ? posScore / total : 0;
    const negRatio = total > 0 ? negScore / total : 0;

    let sentiment, score;
    if (total === 0) {
      sentiment = 'neutral';
      score = 50;
    } else if (posRatio > 0.55) {
      sentiment = 'positive';
      score = Math.min(95, 55 + Math.round(posRatio * 50));
    } else if (negRatio > 0.55) {
      sentiment = 'negative';
      score = Math.min(95, 55 + Math.round(negRatio * 50));
    } else {
      sentiment = 'neutral';
      score = 50;
    }

    return {
      sentiment,
      score,
      posScore: Math.round(posRatio * 100),
      negScore: Math.round(negRatio * 100),
      neutralScore: total === 0 ? 100 : Math.round((1 - posRatio - negRatio) * 100),
      keywords: { positive: [...new Set(foundPos)], negative: [...new Set(foundNeg)] },
      wordCount: tokens.length
    };
  }

  function analyzeMany(comments) {
    return comments.map(c => ({
      ...c,
      analysis: analyze(c.text)
    }));
  }

  function aggregate(analyzed) {
    const counts = { positive: 0, negative: 0, neutral: 0 };
    analyzed.forEach(c => {
      counts[c.analysis?.sentiment || 'neutral']++;
    });
    const total = analyzed.length;
    return {
      counts,
      percentages: {
        positive: total ? Math.round((counts.positive / total) * 100) : 0,
        negative: total ? Math.round((counts.negative / total) * 100) : 0,
        neutral: total ? Math.round((counts.neutral / total) * 100) : 0
      },
      total
    };
  }

  return { analyze, analyzeMany, aggregate };
})();

export default SentimentEngine;
