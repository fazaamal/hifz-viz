(function () {
  'use strict';

  var SIX_HOURS_MINUTES = 360;

  var state = {
    totalPages: 604,
    pagesMemorised: 0,
    pagesPerDay: 2,
    minutesPerPage: 60,
    revisionPagesPerDay: 60,
    minutesPerPageRevision: 1.5,
    startDate: null,
    showTimeAsMinutesOnly: false
  };

  var chart = null;

  var els = {};

  function getTodayStr() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function initRefs() {
    els.form = document.getElementById('inputs-form');
    els.totalPages = document.getElementById('total-pages');
    els.pagesMemorised = document.getElementById('pages-memorised');
    els.pagesPerDay = document.getElementById('pages-per-day');
    els.minutesPerPage = document.getElementById('minutes-per-page');
    els.revisionPagesPerDay = document.getElementById('revision-pages-per-day');
    els.minutesPerPageRevision = document.getElementById('minutes-per-page-revision');
    els.startDate = document.getElementById('start-date');
    els.messages = document.getElementById('messages');
    els.toggleTimeFormat = document.getElementById('toggle-time-format');
    els.summaryRemaining = document.getElementById('summary-remaining');
    els.summaryDays = document.getElementById('summary-days');
    els.summaryDate = document.getElementById('summary-date');
    els.summaryMemorisationTime = document.getElementById('summary-memorisation-time');
    els.summaryRevisionTime = document.getElementById('summary-revision-time');
    els.summaryTotalTime = document.getElementById('summary-total-time');
    els.progressFill = document.getElementById('progress-fill');
    els.progressBar = document.querySelector('.progress-bar');
    els.progressPercentMemorised = document.getElementById('progress-percent-memorised');
    els.progressPercentRemaining = document.getElementById('progress-percent-remaining');
    els.chartCanvas = document.getElementById('chart');
  }

  function parseNum(val, min, fallback) {
    var n = Number(val);
    if (Number.isNaN(n)) return fallback;
    if (min !== undefined && n < min) return min;
    return n;
  }

  function readInputs() {
    state.totalPages = parseNum(els.totalPages.value, 1, 604);
    state.pagesMemorised = parseNum(els.pagesMemorised.value, 0, 0);
    state.pagesPerDay = parseNum(els.pagesPerDay.value, 0, 2);
    state.minutesPerPage = parseNum(els.minutesPerPage.value, 0, 60);
    state.revisionPagesPerDay = parseNum(els.revisionPagesPerDay.value, 0, 60);
    state.minutesPerPageRevision = parseNum(els.minutesPerPageRevision.value, 0, 1.5);

    var dateVal = els.startDate.value;
    if (dateVal) {
      var d = new Date(dateVal);
      state.startDate = Number.isNaN(d.getTime()) ? new Date() : d;
    } else {
      state.startDate = new Date();
    }

    state.pagesMemorised = Math.min(state.pagesMemorised, state.totalPages);

    if (!dateVal || Number.isNaN(new Date(dateVal).getTime())) {
      els.startDate.value = getTodayStr();
    }
  }

  function formatTime(minutes, minutesOnly) {
    if (minutesOnly) {
      return minutes + ' min';
    }
    var h = Math.floor(minutes / 60);
    var m = Math.round(minutes % 60);
    if (h === 0) return m + ' min';
    if (m === 0) return h + 'h';
    return h + 'h ' + m + 'm';
  }

  function formatDate(d) {
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }

  function monthsAndDays(days) {
    if (days < 30) return { months: 0, days: days };
    var months = Math.floor(days / 30);
    var remainder = days % 30;
    return { months: months, days: remainder };
  }

  function renderMessages(result) {
    els.messages.innerHTML = '';
    var frag = document.createDocumentFragment();

    if (result.completed) {
      var p = document.createElement('p');
      p.className = 'msg success';
      p.textContent = 'Congratulations! You have completed the Qur\'an.';
      frag.appendChild(p);
      return els.messages.appendChild(frag);
    }

    if (result.pagesPerDayZero) {
      var err = document.createElement('p');
      err.className = 'msg error';
      err.textContent = 'Pages per day must be greater than 0.';
      frag.appendChild(err);
    }

    if (result.totalDailyMinutes > SIX_HOURS_MINUTES && !result.pagesPerDayZero) {
      var warn = document.createElement('p');
      warn.className = 'msg warning';
      warn.textContent = 'Daily time exceeds 6 hours.';
      frag.appendChild(warn);
    }

    if (result.motivational && !result.pagesPerDayZero) {
      var info = document.createElement('p');
      info.className = 'msg info';
      var m = result.monthsAndDays.months;
      var d = result.monthsAndDays.days;
      var parts = [];
      if (m > 0) parts.push(m + ' month' + (m !== 1 ? 's' : ''));
      if (d > 0 || m === 0) parts.push(d + ' day' + (d !== 1 ? 's' : ''));
      info.textContent = 'You will complete the Qur\'an in ' + parts.join(' and ') + '.';
      frag.appendChild(info);
    }

    els.messages.appendChild(frag);
  }

  function calculate() {
    readInputs();
    var totalPages = state.totalPages;
    var pagesMemorised = state.pagesMemorised;
    var pagesPerDay = state.pagesPerDay;
    var remainingPages = Math.max(0, totalPages - pagesMemorised);
    var pagesPerDayZero = pagesPerDay <= 0;

    var result = {
      remainingPages: remainingPages,
      completed: remainingPages <= 0,
      pagesPerDayZero: pagesPerDayZero,
      daysToFinish: 0,
      completionDate: null,
      dailyMemorisationMinutes: pagesPerDay * state.minutesPerPage,
      dailyRevisionMinutes: state.revisionPagesPerDay * state.minutesPerPageRevision,
      totalDailyMinutes: 0,
      monthsAndDays: null,
      motivational: false
    };

    result.totalDailyMinutes = result.dailyMemorisationMinutes + result.dailyRevisionMinutes;

    if (result.completed) {
      renderMessages(result);
      return result;
    }

    if (pagesPerDayZero) {
      result.daysToFinish = 0;
      result.completionDate = null;
      result.monthsAndDays = { months: 0, days: 0 };
      result.motivational = false;
      renderMessages(result);
      return result;
    }

    result.daysToFinish = Math.ceil(remainingPages / pagesPerDay);
    var completionDate = new Date(state.startDate);
    completionDate.setDate(completionDate.getDate() + result.daysToFinish);
    result.completionDate = completionDate;
    result.monthsAndDays = monthsAndDays(result.daysToFinish);
    result.motivational = true;
    renderMessages(result);
    return result;
  }

  function updateSummaryAndProgress(result) {
    var minutesOnly = state.showTimeAsMinutesOnly;

    if (result.completed) {
      els.summaryRemaining.textContent = '0';
      els.summaryDays.textContent = '—';
      els.summaryDate.textContent = '—';
      els.summaryMemorisationTime.textContent = '—';
      els.summaryRevisionTime.textContent = '—';
      els.summaryTotalTime.textContent = '—';
      els.progressFill.style.width = '100%';
      if (els.progressBar) {
        els.progressBar.setAttribute('aria-valuenow', 100);
      }
      els.progressPercentMemorised.textContent = '100% memorised';
      els.progressPercentRemaining.textContent = '0% remaining';
      return;
    }

    els.summaryRemaining.textContent = String(result.remainingPages);
    els.summaryMemorisationTime.textContent = formatTime(result.dailyMemorisationMinutes, minutesOnly);
    els.summaryRevisionTime.textContent = formatTime(result.dailyRevisionMinutes, minutesOnly);
    els.summaryTotalTime.textContent = formatTime(result.totalDailyMinutes, minutesOnly);

    if (result.pagesPerDayZero) {
      els.summaryDays.textContent = '—';
      els.summaryDate.textContent = 'N/A';
    } else {
      els.summaryDays.textContent = String(result.daysToFinish);
      els.summaryDate.textContent = formatDate(result.completionDate);
    }

    var totalPages = state.totalPages;
    var pct = totalPages > 0 ? Math.round((state.pagesMemorised / totalPages) * 100) : 0;
    pct = Math.min(100, Math.max(0, pct));
    els.progressFill.style.width = pct + '%';
    if (els.progressBar) {
      els.progressBar.setAttribute('aria-valuenow', pct);
    }
    els.progressPercentMemorised.textContent = pct + '% memorised';
    els.progressPercentRemaining.textContent = (100 - pct) + '% remaining';
  }

  function getChartData(result) {
    var totalPages = state.totalPages;
    var pagesMemorised = state.pagesMemorised;
    var remainingPages = result.remainingPages;
    var pagesPerDay = state.pagesPerDay;
    var daysToFinish = result.daysToFinish;

    var labels = [];
    var data = [];

    if (result.completed || result.pagesPerDayZero) {
      labels = [0];
      data = [pagesMemorised];
      return { labels: labels, data: data };
    }

    for (var d = 0; d <= daysToFinish; d++) {
      labels.push(d);
      var newPages = Math.min(d * pagesPerDay, remainingPages);
      data.push(pagesMemorised + newPages);
    }
    return { labels: labels, data: data };
  }

  function updateChart(result) {
    var chartData = getChartData(result);
    if (!chart) {
      chart = new Chart(els.chartCanvas, {
        type: 'line',
        data: {
          labels: chartData.labels,
          datasets: [{
            label: 'Cumulative pages memorised',
            data: chartData.data,
            borderColor: '#1a3c34',
            backgroundColor: 'rgba(26, 60, 52, 0.1)',
            fill: true,
            tension: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              title: { display: true, text: 'Day' },
              grid: { color: 'rgba(26, 60, 52, 0.15)' },
              ticks: { color: '#1a3c34' }
            },
            y: {
              title: { display: true, text: 'Cumulative pages memorised' },
              min: 0,
              max: state.totalPages,
              grid: { color: 'rgba(26, 60, 52, 0.15)' },
              ticks: { color: '#1a3c34' }
            }
          },
          plugins: {
            legend: { display: false }
          }
        }
      });
    } else {
      chart.data.labels = chartData.labels;
      chart.data.datasets[0].data = chartData.data;
      chart.options.scales.y.max = state.totalPages;
      chart.update();
    }
  }

  function recalculate() {
    var result = calculate();
    updateSummaryAndProgress(result);
    updateChart(result);
  }

  function setStartDateToToday() {
    els.startDate.value = getTodayStr();
  }

  function init() {
    initRefs();
    setStartDateToToday();
    els.form.addEventListener('input', recalculate);
    els.form.addEventListener('change', recalculate);
    els.toggleTimeFormat.addEventListener('click', function () {
      state.showTimeAsMinutesOnly = !state.showTimeAsMinutesOnly;
      els.toggleTimeFormat.textContent = state.showTimeAsMinutesOnly ? 'Minutes only' : 'Hours & minutes';
      recalculate();
    });
    recalculate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
