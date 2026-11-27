(function (root) {
  "use strict";

  if (!root) {
    return;
  }

  root.MirsadAI = {
    isConfigured: false,
    status: "unavailable",
    message: "لا توجد خدمة ذكاء اصطناعي متصلة. التحليل الحالي قائم على قواعد محلية فقط.",
    analyze: async function (request) {
      if (!request || (request.type !== "message" && request.type !== "url") || typeof request.text !== "string") {
        throw new Error("يتطلب طلب التحليل النوع والنص المراد فحصه.");
      }
      throw new Error("خدمة الذكاء الاصطناعي غير موصولة. اربطها بخادم آمن قبل استخدامها.");
    }
  };
}(typeof window !== "undefined" ? window : null));
