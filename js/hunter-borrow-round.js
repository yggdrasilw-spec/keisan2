"use strict";

// Same-origin, same-tab handoff. This is practice feedback, not a skill record.
const HunterBorrowRound = (() => {
  const key = "sansu-hunter-borrow-v1";
  const limit = 6;
  const requested = () => new URLSearchParams(location.search).get("practice") === "borrow-v1";
  const reserved = new Set(["11-9","13-7","16-8"]); // The independent items in #borrow/4.
  const questions = pool => pool.filter(({a,b}) => a > 10 && !reserved.has(a+"-"+b));
  function packet() {
    try {
      const value = JSON.parse(sessionStorage.getItem(key));
      return value?.version === 1 ? value : null;
    } catch { return null; }
  }
  function returnUrl() {
    const url = new URL("../sansu-hitotsuzutsu/",location.href);
    const run = packet()?.run;
    if (typeof run === "string" && /^borrow\/4~[1-9]\d*$/.test(run)) url.searchParams.set("run",run);
    url.searchParams.set("hunterReturn","1");
    url.hash = "borrow/4";
    return url.href;
  }
  function tally(results) {
    return {
      answered:results.length,
      withoutHint:results.filter(r => r.ok && !r.hinted).length,
      withHint:results.filter(r => r.ok && r.hinted).length,
    };
  }
  function remember(session) {
    const prior = packet();
    if (prior?.state !== "started" || !Number.isSafeInteger(prior.openedAt) || prior.openedAt !== session.openedAt) return;
    const counts = tally(session.results);
    try {
      sessionStorage.setItem(key,JSON.stringify({
        ...prior,state:"returned",...counts,complete:counts.answered===limit,
      }));
    } catch { /* The fixed return link also works without storage. */ }
  }
  function setup(session) {
    document.getElementById("hunter-borrow-cue").hidden = !session.borrowRound;
    const read = document.getElementById("hunter-borrow-read");
    read.hidden = !session.borrowRound;
    document.getElementById("res-back").textContent = "もどる";
    const link = document.getElementById("hunter-borrow-return");
    link.hidden = !session.borrowRound;
    for (const item of document.querySelectorAll("#ptimer, #result .rsgrid, #hunter-result-reward, #quit-bar > button"))
      item.style.display = session.borrowRound ? "none" : "";
    if (!session.borrowRound) return;
    document.getElementById("peq").setAttribute("aria-live","polite");
    read.onclick = () => {
      const p = session.queue[session.idx];
      if (sess===session && p) hSpeak(textToHira(p.a+" ひく "+p.b+" は？"));
    };
    session.openedAt = packet()?.openedAt;
    link.href = returnUrl();
    link.onclick = () => remember(session);
  }
  function showResult(session) {
    const {answered,withoutHint,withHint} = tally(session.results);
    document.getElementById("rbi").textContent = "★";
    document.getElementById("rt2").textContent = answered===limit ? "6もん やってみたね！" : "ここまで れんしゅうしたね";
    document.getElementById("rs2").textContent = answered+"もんのうち、ヒントなしで せいかい "+withoutHint+"もん。ヒントを 見て せいかい "+withHint+"もん。";
    const back = document.getElementById("res-back");
    back.textContent = "ひとつずつに もどる";
    back.onclick = () => { remember(session); location.assign(returnUrl()); };
    back.focus();
  }
  document.addEventListener("DOMContentLoaded",() => {
    if (!requested()) return;
    document.getElementById("start-screen-tap").style.display = "none";
    const start = document.getElementById("hunter-borrow-start");
    start.hidden = false;
    start.style.minHeight = "44px";
    start.focus();
  });
  return {limit,requested,questions,setup,showResult};
})();
