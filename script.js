(function () {
  "use strict";

  var messageForm = document.getElementById("message-form");
  var urlForm = document.getElementById("url-form");
  var messageInput = document.getElementById("message-input");
  var urlInput = document.getElementById("url-input");
  var messageError = document.getElementById("message-error");
  var urlError = document.getElementById("url-error");
  var messageResult = document.getElementById("message-result");
  var urlResult = document.getElementById("url-result");
  var messageSamples = document.getElementById("message-samples");
  var urlSamples = document.getElementById("url-samples");
  var navToggle = document.querySelector(".nav-toggle");
  var siteNav = document.getElementById("site-nav");

  function updateCount(input, counter) {
    counter.textContent = String(input.value.length);
  }

  messageInput.addEventListener("input", function () {
    updateCount(messageInput, document.getElementById("message-count"));
    messageError.textContent = "";
  });
  urlInput.addEventListener("input", function () {
    updateCount(urlInput, document.getElementById("url-count"));
    urlError.textContent = "";
  });

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) {
      element.className = className;
    }
    if (typeof text === "string") {
      element.textContent = text;
    }
    return element;
  }

  function renderResult(slot, result, submittedValue) {
    slot.replaceChildren();
    var card = make("section", "result-card");
    card.setAttribute("aria-label", "نتيجة الفحص");
    var heading = make("div", "result-heading");
    var headingText = make("div");
    headingText.appendChild(make("h3", "", "نتيجة الفحص"));
    headingText.appendChild(make("p", "", result.type === "url" ? "تم تحليل نص العنوان فقط دون زيارته." : "نتيجة تحليل تجريبي قائم على قواعد واضحة."));
    var badge = make("span", "risk-badge risk-" + result.level, result.label);
    badge.setAttribute("aria-label", "التصنيف: " + result.label);
    heading.append(headingText, badge);
    card.appendChild(heading);

    var score = make("div", "result-score", "مؤشر تراكمي للقواعد: " + result.score + " من 10 — ليس نسبة دقة أو احتمالاً إحصائياً.");
    var track = make("div", "score-track");
    track.setAttribute("aria-hidden", "true");
    var fill = make("div", "score-fill risk-" + result.level);
    fill.style.width = Math.min(result.score * 10, 100) + "%";
    track.appendChild(fill);
    card.append(score, track);

    var columns = make("div", "result-columns");
    var indicatorsColumn = make("section");
    indicatorsColumn.appendChild(make("h4", "", "المؤشرات المكتشفة"));
    var list = make("ul", "indicator-list");
    if (result.indicators.length) {
      result.indicators.forEach(function (indicator) {
        list.appendChild(make("li", "", indicator.label));
      });
    } else {
      list.appendChild(make("li", "no-indicators", "لم تُرصد مؤشرات واضحة وفق القواعد الحالية."));
    }
    indicatorsColumn.appendChild(list);

    var explanationColumn = make("section");
    explanationColumn.appendChild(make("h4", "", "لماذا ظهر هذا التصنيف؟"));
    explanationColumn.appendChild(make("p", "", result.explanation));
    columns.append(indicatorsColumn, explanationColumn);
    card.appendChild(columns);

    var advice = make("section", "result-actions");
    advice.appendChild(make("h4", "", "خطوة حماية مقترحة"));
    advice.appendChild(make("p", "", result.advice));
    card.appendChild(advice);

    if (result.type === "url") {
      var submitted = make("p", "result-disclaimer", "العنوان الذي فحصته: ");
      var address = make("b", "", submittedValue);
      address.setAttribute("dir", "ltr");
      address.style.overflowWrap = "anywhere";
      submitted.appendChild(address);
      card.appendChild(submitted);
    }

    card.appendChild(make("p", "result-disclaimer", "تنويه: هذا النموذج توعوي وقائم على قواعد تجريبية. قد لا يكتشف الاحتيال أو قد يعطي تنبيهاً غير دقيق. لا تعتبر انخفاض المؤشرات دليلاً على الأمان."));
    slot.appendChild(card);
  }

  function handleAnalysis(form, input, errorSlot, resultSlot, analyze) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      errorSlot.textContent = "";
      resultSlot.replaceChildren();
      var value = input.value;
      var button = form.querySelector('button[type="submit"]');
      try {
        analyze(value);
      } catch (error) {
        errorSlot.textContent = error.message;
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }

      input.removeAttribute("aria-invalid");
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.querySelector("span").textContent = "جارٍ التحليل...";

      window.setTimeout(function () {
        try {
          var result = analyze(value);
          renderResult(resultSlot, result, value.trim());
        } catch (error) {
          errorSlot.textContent = error.message;
        } finally {
          button.disabled = false;
          button.removeAttribute("aria-busy");
          button.querySelector("span").textContent = form === messageForm ? "حلّل الرسالة" : "حلّل الرابط";
        }
      }, 250);
    });
  }

  handleAnalysis(messageForm, messageInput, messageError, messageResult, window.MirsadAnalyzer.analyzeMessage);
  handleAnalysis(urlForm, urlInput, urlError, urlResult, window.MirsadAnalyzer.analyzeUrl);

  function closeNavigation() {
    siteNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "افتح قائمة التنقل");
  }

  navToggle.addEventListener("click", function () {
    var isOpen = navToggle.getAttribute("aria-expanded") !== "true";
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "أغلق قائمة التنقل" : "افتح قائمة التنقل");
    siteNav.classList.toggle("is-open", isOpen);
  });
  siteNav.addEventListener("click", function (event) {
    if (event.target.closest("a")) {
      closeNavigation();
    }
  });
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var target = document.querySelector(link.getAttribute("href"));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", link.getAttribute("href"));
        if (link.classList.contains("nav-link")) {
          document.querySelectorAll(".nav-link").forEach(function (navLink) {
            navLink.classList.toggle("is-active", navLink === link);
          });
        }
        closeNavigation();
      }
    });
  });

  function addSamples(select, samples, input) {
    select.replaceChildren(new Option("اختر عينة تجريبية...", ""));
    samples.forEach(function (sample) {
      var option = new Option(sample.title, sample.id);
      select.add(option);
    });
    select.addEventListener("change", function () {
      var chosen = samples.find(function (sample) {
        return sample.id === select.value;
      });
      if (chosen) {
        input.value = chosen.text;
        updateCount(input, document.getElementById(input === messageInput ? "message-count" : "url-count"));
        input.focus();
      }
    });
  }

  fetch("data/samples.json")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("تعذر تحميل بيانات العينات (HTTP " + response.status + ").");
      }
      return response.json();
    })
    .then(function (data) {
      addSamples(messageSamples, data.messages, messageInput);
      addSamples(urlSamples, data.urls, urlInput);
    })
    .catch(function (error) {
      [messageSamples, urlSamples].forEach(function (select) {
        select.replaceChildren(new Option("العينات غير متاحة حالياً", ""));
        select.disabled = true;
      });
      var note = make("p", "field-error", "تعذر تحميل العينات التجريبية: " + error.message + " شغّل المشروع عبر Live Server.");
      document.querySelector(".url-card").appendChild(note);
    });
}());
