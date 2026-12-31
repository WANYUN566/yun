/* 計分與分析。全部由答案重新計算，沒有隨機、也不累加舊分數。 */
window.BM_ENGINE = (() => {
  const D = window.BM_DATA;
  const BEHAVIOR = [2, 3, 4, 5];                              // Q3～Q6
  const TIE_ORDER = [3, 4, 5, 2, 6, 7, 8, 9, 0, 1, 10, 11];   // Q4 Q5 Q6 Q3 Q7 Q8 Q9 Q10 Q1 Q2 Q11 Q12

  const points = (answers, qi, role) => {
    const q = D.questions[qi], pair = q.options[answers[qi]].score;
    return (pair[0] === role ? 2 : pair[1] === role ? 1 : 0) * q.weight;
  };

  function score(answers) {
    const stats = {};
    D.codes.forEach(role => {
      const perQ = D.questions.map((_, qi) => points(answers, qi, role));
      stats[role] = {
        role, perQ,
        total: perQ.reduce((a, b) => a + b, 0),
        behavior: BEHAVIOR.reduce((a, qi) => a + perQ[qi], 0),
        majors: perQ.filter((p, qi) => p === 2 * D.questions[qi].weight).length,
        hits: perQ.filter(Boolean).length
      };
    });
    const ranking = D.codes.map(c => stats[c]).sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      if (b.behavior !== a.behavior) return b.behavior - a.behavior;
      if (b.majors !== a.majors) return b.majors - a.majors;
      for (const qi of TIE_ORDER) if (b.perQ[qi] !== a.perQ[qi]) return b.perQ[qi] - a.perQ[qi];
      return a.role < b.role ? -1 : 1;   // 只有兩者皆為 0 分才可能走到這裡
    });
    const [first, second] = ranking;
    return { stats, ranking, primary: first.role, secondary: second.role,
             gap: first.total - second.total, close: first.total - second.total <= 2 };
  }

  // 引用順序：實際行為（Q3～Q6）→ 價值觀與未來（Q7～Q10）→ 象徵題
  const tier = qi => (qi >= 2 && qi <= 5) ? 0 : (qi >= 6 && qi <= 9) ? 1 : 2;
  function cites(answers, stat, used) {
    return stat.perQ.map((p, qi) => ({ qi, p }))
      .filter(x => x.p && !used.includes(x.qi))
      .sort((a, b) => tier(a.qi) - tier(b.qi) || b.p - a.p || a.qi - b.qi)
      .map(x => x.qi);
  }
  const quote = (answers, qi) => ({
    qi, lead: D.questions[qi].cite,
    text: D.questions[qi].options[answers[qi]].text.replace(/。$/, '')
  });

  function analyze(answers) {
    const r = score(answers);
    const P = D.roles[r.primary], S = D.roles[r.secondary];
    const sp = r.stats[r.primary], ss = r.stats[r.secondary];
    const used = [];
    const take = (stat, by) => {
      const qi = cites(answers, stat, used)[0];
      if (qi === undefined) return null;
      used.push(qi);
      return { ...quote(answers, qi), by };
    };
    // 組合分析引用兩個答案，主要、次要角色各一
    const inPair = [take(sp, 'primary'), take(ss, 'secondary')].filter(Boolean);
    // 「為什麼」段落改引用尚未出現過的答案，避免重複
    const inWhy = [take(sp, 'primary'), take(ss, 'secondary')].filter(Boolean);
    return {
      ...r, P, S, inPair, inWhy,
      pairText: D.pairs[r.primary + r.secondary],
      pairAction: `${P.moment}，${S.nudge}`
    };
  }

  return { score, analyze };
})();
