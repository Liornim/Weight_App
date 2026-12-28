/**
 * Weight — טאב המשקל.
 *
 * אותה שאלה נשאלת בכמה אורכי חלון במקביל: מה קרה למשקל. חלון קצר
 * מגיב מהר ורועש, ארוך יציב ואיטי. הצגתם יחד מראה מתי הם מסכימים —
 * וזה הרגע שבו אפשר להאמין למספר.
 *
 * החלון האחרון בכל אורך הוא לרוב חלקי, ולכן הוא מסומן ואינו נכנס
 * לחישוב הסיכום: ממוצע של יום אחד מול ממוצע של שבוע אינו השוואה.
 */
(function (root) {
  'use strict';

  var Fmt = root.Fmt, Dates = root.Dates, Metrics = root.Metrics,
      Store = root.Store, P = root.Parts;

  var LENGTHS = P.WINDOWS;
  var SHOW = 4;

  /**
   * שלושת המדדים, באותה טבלה בדיוק.
   *
   * good קובע איזה כיוון נחשב טוב: במשקל ובשומן ירידה, בשריר עלייה.
   * זה משנה רק את הצבע, לא את החישוב.
   */
  var METRICS = [
    { value: 'weightKg', label: 'משקל', good: 'down', unit: 'ק״ג' },
    { value: 'bodyFatKg', label: 'שומן', good: 'down', unit: 'ק״ג' },
    { value: 'muscleKg', label: 'שריר', good: 'up', unit: 'ק״ג' }
  ];

  function metricOf(state) {
    return METRICS.filter(function (m) {
      return m.value === state.weightMetric;
    })[0] || METRICS[0];
  }

  /**
   * שורות של שלושת המדדים יחד, לפי תקופה.
   *
   * הם נמדדים באותה שקילה ולכן שייכים לאותה שורה: ירידה במשקל בלי
   * ירידה בשומן היא סיפור אחר מירידה בשניהם, ובטבלאות נפרדות אי
   * אפשר לראות את זה.
   */
  function combinedRows(entries, date, days) {
    var byMetric = {};
    METRICS.forEach(function (m) {
      byMetric[m.value] = Metrics.weightBlocks(entries,
        { days: days, endDate: date, field: m.value });
    });

    var base = byMetric.weightKg;
    if (!base || base.rows.length < 2) return null;

    var recent = base.rows.slice(-SHOW - 1).slice(-SHOW).reverse();

    return recent.map(function (row) {
      var values = [];
      var cells = METRICS.map(function (m) {
        // אותה תקופה בדיוק, בכל אחד מהמדדים
        var match = (byMetric[m.value].rows || []).filter(function (r) {
          return r.from === row.from && r.to === row.to;
        })[0];

        if (!match || !Fmt.isNum(match.mean)) {
          values.push(null, null);
          return '<td class="n flat">—</td><td class="n flat">—</td>';
        }

        values.push(match.mean, Fmt.isNum(match.change) ? match.change : null);
        return '<td class="n">' + Fmt.n(match.mean, 2) + '</td>' +
          '<td class="n">' + P.delta(match.change, 2, m.good) + '</td>';
      }).join('');

      return {
        values: values,
        partial: row.partial,
        period: '<td>' + P.esc(Dates.short(row.from) + '–' + Dates.short(row.to)) +
          '<span class="sub">' + row.days + ' ימים' +
          (row.partial ? ' · עדיין פתוח' : '') + '</span></td>',
        cells: cells
      };
    });
  }

  function rowHtml(r) {
    return '<tr' + (r.partial ? ' class="partial"' : '') + '>' + r.period + r.cells + '</tr>';
  }

  /**
   * השורה העליונה של כל חלון, זו מתחת לזו.
   *
   * כל כרטיס מתחת מראה חלון אחד לאורך זמן. הטבלה הזו מראה את
   * הרגע האחרון בכל אורכי החלון יחד — כך רואים במבט אחד אם
   * הקצרים והארוכים מסכימים על הכיוון.
   */
  function latestCard(entries, date) {
    var firsts = [];
    var rows = LENGTHS.map(function (days) {
      var list = combinedRows(entries, date, days);
      if (!list || !list.length) return '';
      var first = list[0];
      firsts.push(first.values);
      return '<tr' + (first.partial ? ' class="partial"' : '') + '>' +
        '<td class="n"><strong>' + days + '</strong></td>' +
        first.period + first.cells + '</tr>';
    }).filter(Boolean).join('');

    if (!rows) return '';

    /**
     * ממוצע כל השורות, עמודה אחר עמודה.
     *
     * כל חלון לבדו רועש בדרכו; הממוצע שלהם מקזז חלק מהרעש הזה. הוא
     * כולל גם שורות פתוחות, ולכן שורה של יום בודד מושכת אותו.
     */
    var goods = ['down', 'down', 'up'];
    var average = [0, 1, 2, 3, 4, 5].map(function (col) {
      var list = firsts.map(function (v) { return v[col]; })
        .filter(function (v) { return Fmt.isNum(v); });
      if (!list.length) return '<td class="n flat">—</td>';

      var mean = list.reduce(function (a, b) { return a + b; }, 0) / list.length;
      return col % 2 === 0
        ? '<td class="n"><strong>' + Fmt.n(mean, 2) + '</strong></td>'
        : '<td class="n"><strong>' + P.delta(mean, 2, goods[(col - 1) / 2]) +
          '</strong></td>';
    }).join('');

    rows += '<tr class="total">' +
      '<td class="n"><strong>ממוצע</strong></td>' +
      '<td><span class="sub">' + firsts.length + ' חלונות</span></td>' +
      average + '</tr>';

    return P.card('השורה האחרונה בכל חלון', 'מהקצר לארוך',
      P.table(
        [{ label: 'ימים', n: true }, { label: 'תקופה', n: false },
          'משקל', 'שינוי', 'שומן', 'שינוי', 'שריר', 'שינוי'],
        [rows],
        { hint: 'כל שורה היא השורה העליונה של הכרטיס המתאים למטה. ' +
          'שורה חיוורת היא חלון שעדיין פתוח ולכן חלקי.' }));
  }

  /** מחשב את סיכום החלונות המלאים האחרונים */
  function summarise(blocks) {
    var complete = blocks.filter(function (row) { return !row.partial; });
    if (complete.length < 2) return null;

    var used = complete.slice(-SHOW);
    var changes = used.filter(function (row) { return Fmt.isNum(row.change); })
      .map(function (row) { return row.change; });
    if (!changes.length) return null;

    var means = used.map(function (row) { return row.mean; });
    var days = used.reduce(function (sum, row) { return sum + row.days; }, 0);
    var total = used[used.length - 1].mean - used[0].mean;
    var perWindow = changes.reduce(function (sum, v) { return sum + v; }, 0) / changes.length;

    return {
      count: used.length,
      meanWeight: means.reduce(function (sum, v) { return sum + v; }, 0) / means.length,
      perWindow: perWindow,
      perDay: perWindow / used[0].days,
      total: total,
      days: days,
      from: used[0].from,
      to: used[used.length - 1].to
    };
  }

  function windowCard(entries, date, days) {
    var list = combinedRows(entries, date, days);
    if (!list) return '';
    var rows = list.map(rowHtml).join('');

    var r = Metrics.weightBlocks(entries, { days: days, endDate: date });
    var summary = summarise(r.rows);
    var foot = summary
      ? '<div class="wsum">' +
          '<div><span class="k">ממוצע משקל</span><span class="v num">' +
            Fmt.n(summary.meanWeight, 2) + '</span></div>' +
          '<div><span class="k">שינוי לחלון</span><span class="v num">' +
            P.delta(summary.perWindow, 2, 'down') + '</span></div>' +
          '<div><span class="k">שינוי ליום</span><span class="v num">' +
            P.delta(summary.perDay, 3, 'down') + '</span></div>' +
          '<div><span class="k">שינוי כולל</span><span class="v num">' +
            P.delta(summary.total, 2, 'down') + '</span></div>' +
        '</div>' +
        P.hint('הסיכום מבוסס על ' + summary.count + ' חלונות מלאים, ' +
          Dates.short(summary.from) + '–' + Dates.short(summary.to) +
          '. חלון שעדיין פתוח מוצג אך אינו נספר.')
      : P.hint('צריך שני חלונות מלאים כדי לסכם.');

    return P.card('כל ' + days + ' ימים', null,
      P.table(
        [{ label: 'תקופה', n: false },
          'משקל', 'שינוי', 'שומן', 'שינוי', 'שריר', 'שינוי'],
        [rows]) + foot);
  }


  /**
   * גיליון ממוצעים: חלונות של N ימים בשני כיוונים.
   *
   * אחורה — החלון הראשון מסתיים היום, וכל חלון הוא N הימים שלפני הקודם.
   * כך "אחרונים מול קודמים" תמיד מתעדכן ואין חלון פתוח בהווה.
   * קדימה — החלון הראשון מתחיל ביום השקילה הראשון; החלונות קבועים ולא
   * זזים, והאחרון פתוח עד שיתמלא.
   * חלון שחורג מתחילת המעקב או מהיום מסומן כחלקי, ושינוי לא מחושב מולו.
   */
  var AVG_LENGTHS = [3, 5, 7, 9, 10, 11, 12, 13, 14, 18, 21, 28];

  function avgPoints(entries, date) {
    var map = {};
    entries.forEach(function (e) {
      if (e.date <= date && Fmt.isNum(e.weightKg)) map[e.date] = e.weightKg;
    });
    var days = Object.keys(map).sort();
    return days.length ? { map: map, first: days[0] } : null;
  }

  function avgWindow(pts, from, to, partial) {
    var vals = [];
    for (var d = from; d <= to; d = Dates.addDays(d, 1)) if (pts.map[d] !== undefined) vals.push(pts.map[d]);
    if (!vals.length) return null;
    var sorted = vals.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    return {
      from: from, to: to, partial: partial, n: vals.length,
      mean: vals.reduce(function (a, b) { return a + b; }, 0) / vals.length,
      median: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
      min: sorted[0], max: sorted[sorted.length - 1]
    };
  }

  // מהחדש לישן
  function avgBackward(pts, date, n) {
    var out = [];
    for (var end = date; end >= pts.first; end = Dates.addDays(end, -n)) {
      var start = Dates.addDays(end, -(n - 1));
      var w = avgWindow(pts, start < pts.first ? pts.first : start, end, start < pts.first);
      if (w) out.push(w);
    }
    return out;
  }

  // מהחדש לישן, עם עוגן בתחילת המעקב
  function avgForward(pts, date, n) {
    var out = [];
    for (var start = pts.first; start <= date; start = Dates.addDays(start, n)) {
      var end = Dates.addDays(start, n - 1);
      var w = avgWindow(pts, start, end > date ? date : end, end > date);
      if (w) { w.planEnd = end; out.push(w); }
    }
    return out.reverse();
  }

  function withChange(list) {
    return list.map(function (w, i) {
      var prev = list[i + 1];
      var ok = prev && !prev.partial;
      return Object.assign({}, w, { change: ok ? w.mean - prev.mean : null, provisional: ok && w.partial });
    });
  }

  // גירעון בחלון: סה״כ, ממוצע ליום, וכמה ק״ג זה אמור להיות (÷7,700). רק ימים סגורים
  function balCells(w, n) {
    var B = root.Coach && root.Coach.balanceBetween ? root.Coach.balanceBetween(w.from, w.to) : null;
    if (!B) return '<td class="n num">—</td><td class="n num">—</td>';
    var def = -B.total, avg = -B.avg, sg = function (v) { return (v < 0 ? '+' : '') + Fmt.n(Math.abs(Math.round(v)), 0); };
    var cls = def >= 0 ? 'avg-def--good' : 'avg-def--bad';
    return '<td class="n num ' + cls + '">' + sg(def) + '<small class="avg-def__s">' + sg(avg) + ' ליום' +
        (B.days < n ? ' · ' + (B.days === 1 ? 'יום אחד' : B.days + ' ימים') : '') + '</small></td>' +
      '<td class="n num">' + P.delta(B.kg, 2, 'down') + '</td>';
  }

  function avgTable(list, n, openLabel) {
    var rows = withChange(list).map(function (w) {
      var tag = w.partial ? ' <span class="muted">(' + openLabel + ', ' + w.n + ')</span>' : '';
      return '<tr><td><span dir="ltr">' + P.esc(Dates.short(w.from) + '–' + Dates.short(w.to)) + '</span>' + tag + '</td>' +
        '<td class="n num">' + Fmt.n(w.mean, 2) + '</td>' +
        '<td class="n num' + (w.provisional ? ' avg-prov' : '') + '">' + P.delta(w.change, 2, 'down') + '</td>' +
        '<td class="n num">' + Fmt.n(w.median, 1) + '</td>' + balCells(w, n) + '</tr>';
    });
    return P.table([{ label: 'תקופה', n: false }, 'ממוצע', 'שינוי', 'חציון', 'גירעון', 'ק״ג לפי גירעון'], rows);
  }


  // גרף קו של ממוצעי החלונות, מהישן לחדש. חלון חלקי/פתוח — נקודה חלולה.
  function avgChart(list) {
    var pts = list.slice().reverse();
    if (pts.length < 2) return '';
    var W = 340, H = 150, L = 40, R = 12, T = 20, B = 24;
    var vals = pts.map(function (w) { return w.mean; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var pad = Math.max(0.2, (hi - lo) * 0.15); lo -= pad; hi += pad;
    var x = function (i) { return L + (pts.length === 1 ? 0 : i * (W - L - R) / (pts.length - 1)); };
    var y = function (v) { return T + (hi - v) * (H - T - B) / (hi - lo); };
    var grid = [lo + pad, (lo + hi) / 2, hi - pad].map(function (v) {
      return '<line class="ac-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/>' +
        '<text class="ac-ax" x="' + (L - 4) + '" y="' + (y(v) + 3).toFixed(1) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
    }).join('');
    var line = pts.filter(function (w) { return !w.partial; });
    var path = line.length > 1 ? '<polyline class="ac-line" points="' + pts.map(function (w, i) {
      return w.partial ? null : x(i).toFixed(1) + ',' + y(w.mean).toFixed(1);
    }).filter(Boolean).join(' ') + '"/>' : '';
    var showAll = pts.length <= 8;
    var dots = pts.map(function (w, i) {
      var lbl = (showAll || i === 0 || i === pts.length - 1)
        ? '<text class="ac-v" x="' + (x(i) + (i === 0 ? 3 : i === pts.length - 1 ? -3 : 0)).toFixed(1) + '" y="' + (y(w.mean) - 7).toFixed(1) + '" text-anchor="' + (i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle') + '">' + w.mean.toFixed(1) + '</text>' : '';
      return '<circle class="' + (w.partial ? 'ac-dot ac-open' : 'ac-dot') + '" cx="' + x(i).toFixed(1) + '" cy="' + y(w.mean).toFixed(1) + '" r="3.5"/>' + lbl;
    }).join('');
    var xl = '<text class="ac-ax" x="' + L + '" y="' + (H - 6) + '" text-anchor="start">' + Dates.short(pts[0].to) + '</text>' +
      '<text class="ac-ax" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + Dates.short(pts[pts.length - 1].to) + '</text>';
    return '<svg class="avg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="ממוצע המשקל בכל חלון">' +
      grid + path + dots + xl + '</svg>';
  }

  function avgSheet(entries, date) {
    var pts = avgPoints(entries, date);
    if (!pts) return '';
    var lines = [];
    var folds = [];
    AVG_LENGTHS.forEach(function (n) {
      var back = avgBackward(pts, date, n);
      var fwd = avgForward(pts, date, n);
      if (back.length < 1) return;
      var cur = back[0], prev = back[1];
      var ch = prev && !prev.partial ? cur.mean - prev.mean : null;
      lines.push('<tr><td>' + n + ' מול ' + n + '</td>' +
        '<td class="n num">' + Fmt.n(cur.mean, 2) + '</td>' +
        '<td class="n num">' + (prev ? Fmt.n(prev.mean, 2) + (prev.partial ? '*' : '') : '—') + '</td>' +
        '<td class="n num">' + P.delta(ch, 2, 'down') + '</td>' +
        '<td class="n num">' + P.delta(ch === null ? null : ch / n * 7, 2, 'down') + '</td></tr>');
      var fc = withChange(fwd);
      var open = fc.length && fc[0].partial ? fc[0] : null;
      var left = open ? Dates.diffDays ? Dates.diffDays(date, open.planEnd) : Math.round((Date.parse(open.planEnd) - Date.parse(date)) / 864e5) : 0;
      var sgn = function (v) { return v === null || v === undefined ? '—' : (v > 0.005 ? '+' : v < -0.005 ? '−' : '') + Fmt.n(Math.abs(v), 2); };
      var leftTxt = open ? (left === 1 ? 'נשאר יום אחד' : 'נשארו ' + left + ' ימים') + ' לסגירה' : 'החלון סגור';
      var pct = open ? Math.round((n - left) / n * 100) : 100;
      var pctCls = pct >= 90 ? 'hi' : pct >= 50 ? 'mid' : 'lo';
      // 3 שינויים: הנוכחי (החלון הפתוח, או זה שנסגר אחרון) ושניים לפניו
      var chs = fc.filter(function (x) { return x.change !== null; }).slice(0, 3);
      var names = ['נוכחי', 'קודם', 'לפניו'];
      var stats = chs.length ? chs.map(function (x, i) {
        return names[i] + ' <span class="ltrn">' + sgn(x.change) + '</span>';
      }).join(' · ') : 'שינוי —';
      folds.push('<details class="fold avg-fold ' + (open ? 'avg-fold--open' : 'avg-fold--closed') + '"><summary><span class="avg-fold__t">' +
        '<span class="avg-fold__h"><b>' + n + ' ימים</b> <span class="avg-fold__left">· ' + leftTxt + '</span> <span class="avg-pct avg-pct--' + pctCls + '">' + pct + '%</span></span>' +
        '<span class="avg-bar"><span class="avg-bar__f avg-pct--' + pctCls + '" style="width:' + pct + '%"></span></span><span class="avg-fold__s">' + stats + '</span></span></summary><div class="body">' +
        '<h4 class="avg-h">מתחילת המעקב קדימה</h4>' + avgChart(fwd) + avgTable(fwd, n, 'פתוח') +
        '<h4 class="avg-h">מהיום אחורה</h4>' + avgChart(back) + avgTable(back, n, 'חלקי') +
        '</div></details>');
    });
    var summary = P.card('ממוצעים: אחרונים מול קודמים', 'מהיום אחורה. כל שורה: ממוצע N הימים האחרונים מול N הימים שלפניהם',
      P.table([{ label: 'חלון', n: false }, 'אחרונים', 'קודמים', 'שינוי', 'לשבוע'], lines) +
      P.hint('* החלון הקודם חורג מתחילת המעקב, ולכן לא מחושב מולו שינוי. ' +
        'ימים בלי שקילה פשוט לא נספרים בממוצע. לפירוט מלא בכל אורך — לחצו על החלון למטה: ' +
        'גם מהיום אחורה וגם מתחילת המעקב קדימה (חלונות קבועים, האחרון פתוח).'));
    return summary + folds.join('');
  }

  /**
   * איזה אורך חלון לסמוך עליו.
   *
   * לא "הכי טוב" במובן של הירידה הגדולה ביותר — זו בחירה של המספר
   * שמחמיא ביותר. החלון הארוך ביותר שיש לו לפחות שלושה חלונות
   * מלאים הוא זה שהרעש בו הקטן ביותר, ולכן הוא מייצג.
   */
  function recommend(entries, date, field) {
    var best = null;

    LENGTHS.forEach(function (days) {
      var r = Metrics.weightBlocks(entries,
        { days: days, endDate: date, field: field || 'weightKg' });
      var complete = r.rows.filter(function (row) { return !row.partial; });
      if (complete.length < 3) return;
      var summary = summarise(r.rows);
      if (summary) best = { days: days, summary: summary };
    });

    return best;
  }

  function render(state) {
    var entries = Store.getEntries();
    var settings = Store.getSettings();
    var date = state.date;

    var d = Metrics.dashboard(entries, settings, { endDate: date });
    if (!d.ok) {
      return P.section('משקל', P.card(null, null, P.empty('עוד אין מספיק שקילות.')));
    }


    // הערך הנוכחי של כל מדד, כממוצע שבוע ולא כמדידה בודדת
    var current = function (field) {
      if (field === 'weightKg') {
        var pts = avgPoints(entries, date);
        var b = pts ? avgBackward(pts, date, 7) : [];
        return b.length ? b[0].mean : null;
      }
      var r = Metrics.weightBlocks(entries,
        { days: 7, endDate: date, field: field });
      var complete = r.rows.filter(function (row) { return !row.partial; });
      return complete.length ? complete[complete.length - 1].mean : null;
    };

    var tile = function (m) {
      var value = current(m.value);
      return P.tile('', m.label, value === null ? '—' : Fmt.n(value, 1),
        'ממוצע 7 ימים אחרונים');
    };

    // שקילה גבוהה ונמוכה בכל התקופה, עם התאריך
    var ext = [];
    var allPts = avgPoints(entries, date);
    if (allPts) {
      var ds = Object.keys(allPts.map).sort(), hiD = ds[0], loD = ds[0];
      ds.forEach(function (k) {
        if (allPts.map[k] > allPts.map[hiD]) hiD = k;
        if (allPts.map[k] < allPts.map[loD]) loD = k;
      });
      ext.push(P.tile('', 'משקל מקסימום', Fmt.n(allPts.map[hiD], 1), Dates.short(hiD)));
      ext.push(P.tile('', 'משקל מינימום', Fmt.n(allPts.map[loD], 1), Dates.short(loD)));
    }

    var head = P.card(null, null,
      P.tiles(METRICS.filter(function (m) { return current(m.value) !== null; }).map(tile).concat(ext)) +
      P.hint('ימים במעקב: ' + d.spanDays + ', מ-' + Dates.short(d.firstDate) +
        '. הערך הוא ממוצע 7 הימים האחרונים, לא שקילה בודדת.'));

    return P.section('משקל — ממוצעים לפי חלונות',
      head + avgSheet(entries, date) + (root.Coach && root.Coach.halvesCard ? root.Coach.halvesCard(14) : ''));
  }

  root.WeightTab = {
    render: render, summarise: summarise, recommend: recommend,
    avgBackward: avgBackward, avgForward: avgForward, avgPoints: avgPoints,
    LENGTHS: LENGTHS, METRICS: METRICS, metricOf: metricOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
