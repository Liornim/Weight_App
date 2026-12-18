/**
 * באתר (v2) היום מתחלף ב-4 בבוקר ולא בחצות: עד 04:00 עוד מוצג ונרשם היום הקודם.
 * מעבר ידני: אם היום הקודם כבר נסגר בקובץ (יש לו kcal וצעדים), עוברים ליום החדש מיד אחרי חצות.
 * עוטף את Dates.today המשותף רק בדף הזה — האפליקציה הישנה לא מושפעת.
 */
(function (root) {
  'use strict';
  var DAY_START_HOURS = 4;
  if (!root.Dates || typeof root.Dates.today !== 'function') return;
  function iso(dt) {
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }
  // תאריכים שנסגרו ידנית בקובץ; coach.js ממלא את זה כשהנתונים נטענים
  root.Dates.closedDays = {};
  root.Dates.today = function () {
    var shifted = iso(new Date(Date.now() - DAY_START_HOURS * 3600000));
    var cal = iso(new Date());
    return cal !== shifted && root.Dates.closedDays[shifted] ? cal : shifted;
  };
})(typeof window !== 'undefined' ? window : this);
