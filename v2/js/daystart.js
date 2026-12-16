/**
 * באתר (v2) היום מתחלף ב-4 בבוקר ולא בחצות: עד 04:00 עוד מוצג ונרשם היום הקודם.
 * עוטף את Dates.today המשותף רק בדף הזה — האפליקציה הישנה לא מושפעת.
 */
(function (root) {
  'use strict';
  var DAY_START_HOURS = 4;
  if (!root.Dates || typeof root.Dates.today !== 'function') return;
  root.Dates.today = function () {
    var now = new Date(Date.now() - DAY_START_HOURS * 3600000);
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  };
})(typeof window !== 'undefined' ? window : this);
