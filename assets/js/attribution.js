(function () {
  "use strict";

  if (window.EEAttribution) return;

  var privacyMode = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  var STORAGE_FIRST = "ee_attribution_first_v1";
  var STORAGE_LAST = "ee_attribution_last_v1";
  var MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
  var CAMPAIGN_KEYS = [
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "gclid", "gbraid", "wbraid", "fbclid", "msclkid", "ttclid"
  ];
  var AFFILIATE_HOSTS = {
    "mindobirdwatching.com": "mindo_bird_watching",
    "www.mindobirdwatching.com": "mindo_bird_watching",
    "experiencetheamazon.com": "experience_the_amazon",
    "www.experiencetheamazon.com": "experience_the_amazon",
    "chocoandinotours.com": "choco_andino_tours",
    "www.chocoandinotours.com": "choco_andino_tours",
    "mindotours.com": "mindo_tours",
    "www.mindotours.com": "mindo_tours",
    "mindotrailclub.com": "mindo_trail_club",
    "www.mindotrailclub.com": "mindo_trail_club",
    "thecloudforestretreat.com": "the_cloud_forest_retreat",
    "www.thecloudforestretreat.com": "the_cloud_forest_retreat"
  };

  function safeStorageGet(key) {
    if (privacyMode) return null;
    try {
      var value = JSON.parse(localStorage.getItem(key) || "null");
      if (!value || !value.captured_at) return null;
      if (Date.now() - Date.parse(value.captured_at) > MAX_AGE_MS) {
        localStorage.removeItem(key);
        return null;
      }
      return value;
    } catch (error) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    if (privacyMode) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
  }

  function cleanLocation(value) {
    if (!value) return "";
    try {
      var url = new URL(value, window.location.origin);
      return url.origin + url.pathname;
    } catch (error) {
      return String(value).split("?")[0].split("#")[0];
    }
  }

  function referringHost() {
    if (!document.referrer) return "";
    try {
      var host = new URL(document.referrer).hostname.replace(/^www\./, "");
      return host === window.location.hostname.replace(/^www\./, "") ? "" : host;
    } catch (error) {
      return "";
    }
  }

  function organicSource(host) {
    if (!host) return "";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/(^|\.)bing\.com$/.test(host)) return "bing";
    if (/(^|\.)search\.yahoo\.com$/.test(host)) return "yahoo";
    if (/(^|\.)duckduckgo\.com$/.test(host)) return "duckduckgo";
    if (/(^|\.)ecosia\.org$/.test(host)) return "ecosia";
    if (/(^|\.)baidu\.com$/.test(host)) return "baidu";
    return "";
  }

  function capture() {
    var params = new URLSearchParams(window.location.search);
    var host = referringHost();
    var organic = organicSource(host);
    var touch = {
      captured_at: new Date().toISOString(),
      landing_page: cleanLocation(window.location.href),
      referrer: cleanLocation(document.referrer),
      source: params.get("utm_source") || (organic || host || "direct"),
      medium: params.get("utm_medium") || (organic ? "organic" : (host ? "referral" : "(none)")),
      campaign: params.get("utm_campaign") || "",
      term: params.get("utm_term") || "",
      content: params.get("utm_content") || ""
    };
    CAMPAIGN_KEYS.slice(5).forEach(function (key) {
      touch[key] = params.get(key) || "";
    });
    return touch;
  }

  function hasCampaignSignal(touch) {
    return Boolean(touch.campaign || touch.source !== "direct" || CAMPAIGN_KEYS.slice(5).some(function (key) {
      return Boolean(touch[key]);
    }));
  }

  var current = capture();
  var first = safeStorageGet(STORAGE_FIRST);
  var last = safeStorageGet(STORAGE_LAST);
  if (!first) {
    first = current;
    safeStorageSet(STORAGE_FIRST, first);
  }
  if (!last || hasCampaignSignal(current)) {
    last = current;
    safeStorageSet(STORAGE_LAST, last);
  }

  // Preserve only known, public company context; never copy arbitrary query data.
  var COMPANY_CONTEXT_KEY = "ee_company_context_v1";
  var companyRoutes = {
    "mindo-tours": ["/recommendations/members/andes/mindo/mindo-tours/", "/es/recomendados/miembros/andes/mindo/mindo-tours/"],
    "choco-andino-tours": ["/recommendations/members/andes/choco-andino/choco-andino-tours/", "/es/recomendados/miembros/andes/choco-andino/choco-andino-tours/"],
    "experience-the-amazon": ["/recommendations/members/amazon/experience-the-amazon/", "/es/recomendados/miembros/amazonia/experience-the-amazon/"]
  };
  companyRoutes["bear-canyon-lodge"] = ["/recommendations/members/andes/pimampiro/bear-canyon-lodge/", "/es/recomendados/miembros/andes/pimampiro/bear-canyon-lodge/"];
  companyRoutes["cafe-frajares"] = ["/recommendations/members/andes/choco-andino/nanegalito/cafe-frajares/", "/es/recomendados/miembros/choco-andino/nanegalito/cafe-frajares/"];
  var companyContext = null;
  try {
    var contextParams = new URLSearchParams(window.location.search);
    var company = contextParams.get("ee_partner");
    var profile = contextParams.get("ee_profile");
    var contextLanguage = contextParams.get("ee_language");
    if (companyRoutes[company] && companyRoutes[company].indexOf(profile) !== -1 && ["en", "es"].indexOf(contextLanguage) !== -1) {
      companyContext = { partner_slug: company, referral_profile: "https://experienceecuador.com" + profile, referral_language: contextLanguage, captured_at: new Date().toISOString() };
      sessionStorage.setItem(COMPANY_CONTEXT_KEY, JSON.stringify(companyContext));
    } else {
      var savedContext = JSON.parse(sessionStorage.getItem(COMPANY_CONTEXT_KEY) || "null");
      if (savedContext && Date.now() - Date.parse(savedContext.captured_at) < MAX_AGE_MS && companyRoutes[savedContext.partner_slug] && companyRoutes[savedContext.partner_slug].some(function(path){return savedContext.referral_profile === "https://experienceecuador.com" + path;}) && ["en", "es"].indexOf(savedContext.referral_language) !== -1) companyContext = savedContext;
    }
  } catch (error) {}

  // Separately preserve consented, client-reported acquisition from the sister site.
  // This never overwrites EE first/last touch or asserts identity across domains.
  var originTouch = null;
  var originKey = "ee_origin_touch_v1";
  if (!privacyMode) try {
    var originParams = new URLSearchParams(location.search);
    if (originParams.get("ee_origin_site") === "experiencetheamazon.com") {
      var originAt = originParams.get("ee_origin_at");
      var originAge = Date.now() - Date.parse(originAt);
      if (Number.isFinite(originAge) && originAge >= 0 && originAge < MAX_AGE_MS) {
        originTouch = { origin_site: "experiencetheamazon.com", origin_first_touch_at: originAt };
        ["source", "medium", "campaign", "term", "content"].forEach(function (key) {
          var value = String(originParams.get("ee_origin_" + key) || "").slice(0, 200);
          originTouch["origin_first_touch_" + key] = value.includes("@") ? "" : value;
        });
        var landing = cleanLocation(originParams.get("ee_origin_landing_page"));
        if (landing && ["experiencetheamazon.com", "www.experiencetheamazon.com"].includes(new URL(landing).hostname)) originTouch.origin_first_landing_page = landing;
        var originRef = cleanLocation(originParams.get("ee_origin_referrer"));
        if (originRef) originTouch.origin_first_referrer = new URL(originRef).origin;
        sessionStorage.setItem(originKey, JSON.stringify({ data: originTouch, at: Date.now() }));
      }
    } else {
      var savedOrigin = JSON.parse(sessionStorage.getItem(originKey) || "null");
      if (savedOrigin && Date.now() - savedOrigin.at < 30 * 60 * 1000) originTouch = savedOrigin.data;
    }
  } catch (_) {}

  function payload() {
    var result = {
      first_touch_source: first.source || "",
      first_touch_medium: first.medium || "",
      first_touch_campaign: first.campaign || "",
      first_touch_term: first.term || "",
      first_touch_content: first.content || "",
      first_landing_page: first.landing_page || "",
      first_referrer: first.referrer || "",
      first_touch_at: first.captured_at || "",
      last_touch_source: last.source || "",
      last_touch_medium: last.medium || "",
      last_touch_campaign: last.campaign || "",
      last_touch_term: last.term || "",
      last_touch_content: last.content || "",
      last_landing_page: last.landing_page || "",
      last_referrer: last.referrer || "",
      last_touch_at: last.captured_at || "",
      current_page: cleanLocation(window.location.href)
    };
    CAMPAIGN_KEYS.slice(5).forEach(function (key) {
      result["first_" + key] = first[key] || "";
      result["last_" + key] = last[key] || "";
    });
    if (companyContext) {
      result.partner_slug = companyContext.partner_slug;
      result.referral_profile = companyContext.referral_profile;
      result.referral_language = companyContext.referral_language;
    }
    if (originTouch) Object.assign(result, originTouch);
    return result;
  }

  function eventParameters() {
    var data = payload();
    var result = {
      first_touch_source: data.first_touch_source,
      first_touch_medium: data.first_touch_medium,
      first_touch_campaign: data.first_touch_campaign,
      last_touch_source: data.last_touch_source,
      last_touch_medium: data.last_touch_medium,
      last_touch_campaign: data.last_touch_campaign,
      first_landing_page: data.first_landing_page
    };
    if (window.EE_ENV && !window.EE_ENV.isProduction && window.EE_ENV.analyticsEnabled) {
      result.debug_mode = true;
    }
    return result;
  }

  function decoratePayload(target) {
    return Object.assign(target || {}, payload(), window.EEReferrals ? window.EEReferrals.formContext() : {});
  }

  function addFormFields(root) {
    var values = payload();
    Array.prototype.forEach.call((root || document).querySelectorAll("form"), function (form) {
      Object.keys(values).forEach(function (name) {
        var input = form.querySelector('input[type="hidden"][name="' + name + '"]');
        if (!input) {
          input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          form.appendChild(input);
        }
        input.value = values[name];
        input.setAttribute("value", values[name]);
      });
    });
  }

  function decorateAffiliateLinks(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("a[href]"), function (anchor) {
      var url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch (error) {
        return;
      }
      var affiliate = AFFILIATE_HOSTS[url.hostname.toLowerCase()];
      if (!affiliate) return;
      if (!url.searchParams.has("utm_source")) url.searchParams.set("utm_source", "experienceecuador");
      if (!url.searchParams.has("utm_medium")) url.searchParams.set("utm_medium", "referral");
      if (!url.searchParams.has("utm_campaign")) url.searchParams.set("utm_campaign", "affiliate_network");
      if (!url.searchParams.has("utm_content")) url.searchParams.set("utm_content", affiliate);
      anchor.href = url.toString();
    });
  }

  function initializeDocument() {
    addFormFields(document);
    decorateAffiliateLinks(document);
  }

  window.EEAttribution = {
    getPayload: payload,
    getEventParameters: eventParameters,
    decoratePayload: decoratePayload,
    refreshForms: addFormFields,
    decorateAffiliateLinks: decorateAffiliateLinks
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(Object.assign({ event: "traffic_attribution" }, eventParameters()));

  if (!window.__eeReferralsLoading) {
    window.__eeReferralsLoading=true;
    var referralsScript=document.createElement("script");referralsScript.src="/assets/js/referrals.js?v=20261210-referrals-v2";referralsScript.async=true;document.head.appendChild(referralsScript);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initializeDocument);
  else initializeDocument();
})();
