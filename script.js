// 6주차: click(테마)·input(글자 수)·change(제보 종류) 이벤트와 기능 탭을 추가합니다.
// 7주차: 물건 정보 → 장소·연락 → 확인 → 완료로 이어지는 단계별 제보 흐름을 추가합니다.
// 중간고사: 완료된 제보를 '내 제보 목록'에 쌓아 다시 보거나 취소할 수 있게 합니다.
// 9주차: 이메일만 남기던 빠른 제보를 지우고, 단계별 제보 하나로 합쳤습니다.
// 10주차: 주소(#)에 맞춘 현재 메뉴 표시, 모바일 메뉴 버튼, 내 제보 목록 상태 필터를 추가합니다.
// 11주차: 현재 메뉴 제목 반영, 모바일 메뉴 Esc 닫기, 결과 상태 알림, 취소 후 초점 복귀, 빈 결과 전체 보기를 추가합니다.
// 12주차: 재사용 UI 컴포넌트(탭·아코디언·모달), 반응형 탐색, 데이터 기반 제보 카드 구조를 정리합니다.
// 13주차: 작성 중 입력·선택·진행 단계 임시 보관·복구·초기화와 완료 목록 유지 기능을 추가합니다.
// 14주차: 저장 뒤 접수됨 목록 전환, 초기화·수정 시 입력 초점 이동, 바로 제보하기 진입 연동을 추가합니다.
// 기말 완성: 어두운 테마 새로고침 유지, 완료 화면 목록 이동 초점·버튼 개선, 상태 변경 저장 실패 복구를 추가합니다.
console.log("JavaScript가 연결되었습니다.");

// 1. 변하지 않는 값은 const로 저장합니다.
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const itemInfoLimit = 30;
const itemInfoWarningLength = 25;
const draftKey = "campus-lost-found-draft-v1";
const reportsKey = "campus-lost-found-reports-v1";
const themeKey = "campus-lost-found-theme-v1";

// 제보 종류(분실/습득)마다 달라지는 문구입니다.
const reportTypes = {
  lost: { label: "분실" },
  found: { label: "습득" }
};

// 접수 날짜를 한국어 형식으로 바꿉니다.
const reportDateFormatter = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric"
});

// 2. 제보 전후로 바뀌는 상태는 let으로 저장합니다.
let reportCount = 0; // Number: 이번 방문에서 접수한 제보 수

// 3. JavaScript가 바꿀 요소를 id로 찾습니다.
const themeButton = document.querySelector("#themeButton");
const navLinks = document.querySelectorAll(".main-nav a");
const menuToggle = document.querySelector("#menu-toggle");
const mainNav = document.querySelector("#main-nav");

// ---------- 공통 DOM·날짜 도우미 ----------

// 태그·클래스·텍스트를 한 번에 만드는 재사용 도우미입니다.
function createText(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }
  element.textContent = text;
  return element;
}

function formatReportDate(isoString) {
  const parsed = new Date(isoString);

  if (Number.isNaN(parsed.getTime())) {
    return isoString || "";
  }
  return reportDateFormatter.format(parsed);
}

// 요약 목록(dl)을 행 배열로 채웁니다. 확인·완료 화면과 상세 모달에서 함께 씁니다.
function renderSummaryRows(listElement, rows, withEditButtons) {
  listElement.textContent = "";
  rows.forEach((row) => {
    const wrapper = document.createElement("div");
    const term = createText("dt", "", row.label);
    const detail = createText("dd", "", row.value);

    wrapper.append(term, detail);

    if (withEditButtons === true && row.step !== undefined) {
      const editButton = createText("button", "button text-button edit-button", "수정");

      editButton.type = "button";
      editButton.dataset.step = String(row.step);
      if (row.fieldId) {
        editButton.dataset.field = row.fieldId;
      }
      editButton.setAttribute("aria-label", `${row.label} 수정`);
      detail.append(editButton);
    }
    listElement.append(wrapper);
  });
}

// ---------- 반응형 탐색 컴포넌트 ----------

// 주소에 #가 없거나 메뉴에 없는 위치(#top 등)면 첫 메뉴를, 있으면 같은 href를 가진 메뉴 하나만 현재 위치로 표시합니다.
function updateCurrentNav() {
  const currentHash = window.location.hash;
  const hasMatchingNav = Array.from(navLinks).some(
    (link) => link.getAttribute("href") === currentHash
  );

  navLinks.forEach((link) => {
    const current = hasMatchingNav
      ? link.getAttribute("href") === currentHash
      : link === navLinks[0];

    link.classList.toggle("is-current", current);

    if (current) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  const currentLink = document.querySelector('.main-nav a[aria-current="location"]');
  const pageName = currentLink ? currentLink.textContent.trim() : "홈";
  document.title = `${pageName} | 캠퍼스 분실물`;
}

function closeMobileNav() {
  mainNav.classList.remove("is-open");
  menuToggle.textContent = "메뉴 열기";
  menuToggle.setAttribute("aria-expanded", "false");
}

window.addEventListener("hashchange", updateCurrentNav);
updateCurrentNav();

menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("is-open");

  menuToggle.textContent = isOpen ? "메뉴 닫기" : "메뉴 열기";
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

// 목적지를 고르면 이동한 뒤 펼쳐 둔 메뉴를 닫습니다.
navLinks.forEach((link) => {
  link.addEventListener("click", closeMobileNav);
});

// ---------- 화면 테마 전환 ----------

function applyTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  themeButton.textContent = isDark
    ? "밝은 테마로 바꾸기"
    : "어두운 테마로 바꾸기";
  themeButton.setAttribute("aria-pressed", String(isDark));
}

function restoreTheme() {
  try {
    const savedTheme = localStorage.getItem(themeKey);
    if (savedTheme === "dark") {
      applyTheme(true);
    } else if (savedTheme === "light") {
      applyTheme(false);
    }
  } catch {}
}

function handleThemeClick() {
  const isDark = !document.body.classList.contains("dark");
  applyTheme(isDark);
  try {
    localStorage.setItem(themeKey, isDark ? "dark" : "light");
  } catch {}
}

restoreTheme();
themeButton.addEventListener("click", handleThemeClick);

// 이메일에 문제가 있으면 안내 문구를, 없으면 빈 문자열을 반환합니다.
function checkEmail(email) {
  if (email === "") {
    return "이메일을 입력해 주세요.";
  }
  if (email.includes("@") === false) {
    return "이메일에는 @가 들어가야 해요. 예: name@example.com";
  }
  if (emailPattern.test(email) === false) {
    return "이메일 형식을 확인해 주세요. 예: name@example.com";
  }
  return "";
}

// 접수 완료 문구를 반환합니다. 학교 메일(.ac.kr)이면 문구가 달라집니다.
function makeReportMessage(typeLabel, email, count) {
  if (email.toLowerCase().endsWith(".ac.kr") === true) {
    return `${typeLabel} ${count}번째 제보가 접수되었습니다. 학교 메일로 연락드릴게요.`;
  }
  return `${typeLabel} ${count}번째 제보가 접수되었습니다. 입력하신 메일로 연락드릴게요.`;
}

// ---------- 컴포넌트 A: 재사용 탭 컴포넌트 ----------

function initTabs(tabContainer) {
  const tabList = tabContainer.querySelector('[role="tablist"]');
  if (!tabList) return;

  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  const panels = Array.from(tabContainer.querySelectorAll('[role="tabpanel"]'));
  const statusEl = tabContainer.querySelector(".component-status");

  function selectTab(targetTab, shouldFocus) {
    const activeIndex = tabs.indexOf(targetTab);
    if (activeIndex === -1) return;

    tabs.forEach((tab) => {
      const isSelected = tab === targetTab;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
    });

    const targetSelector = targetTab.dataset.target;
    const targetPanel = targetSelector
      ? tabContainer.querySelector(targetSelector)
      : tabContainer.querySelector(`#${targetTab.getAttribute("aria-controls")}`);

    panels.forEach((panel) => {
      const isActive = panel === targetPanel;
      panel.classList.toggle("is-active", isActive);
      panel.hidden = !isActive;
    });

    if (statusEl) {
      const label = targetTab.textContent.trim();
      statusEl.textContent = `현재 선택한 기능: ${label} (${activeIndex + 1} / ${tabs.length})`;
    }

    if (shouldFocus) {
      targetTab.focus();
    }
  }

  tabList.addEventListener("click", (event) => {
    const clickedTab = event.target.closest('[role="tab"]');
    if (!clickedTab || !tabList.contains(clickedTab)) return;
    selectTab(clickedTab, false);
  });

  tabList.addEventListener("keydown", (event) => {
    const currentTab = event.target.closest('[role="tab"]');
    if (!currentTab || !tabList.contains(currentTab)) return;

    const currentIndex = tabs.indexOf(currentTab);
    let nextIndex = -1;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex === -1) return;

    event.preventDefault();
    selectTab(tabs[nextIndex], true);
  });
}

document.querySelectorAll('[data-component="tabs"]').forEach(initTabs);

// ---------- 컴포넌트 B: 재사용 아코디언 컴포넌트 ----------

function initAccordion(container) {
  const triggers = Array.from(container.querySelectorAll(".accordion-trigger"));
  const statusEl = container.closest("section")?.querySelector(".component-status");

  function updateStatus(changedQuestion, isOpen) {
    if (!statusEl) return;

    const openCount = triggers.filter(
      (trigger) => trigger.getAttribute("aria-expanded") === "true"
    ).length;

    if (changedQuestion) {
      const actionText = isOpen ? "열었습니다" : "닫았습니다";
      statusEl.textContent = `‘${changedQuestion}’ 답변을 ${actionText}. (총 ${triggers.length}개 중 ${openCount}개 열림)`;
      return;
    }

    statusEl.textContent = openCount > 0
      ? `총 ${triggers.length}개 질문 중 ${openCount}개가 열려 있습니다.`
      : `현재 열린 질문이 없습니다. (총 ${triggers.length}개 중 0개 열림)`;
  }

  function toggleItem(trigger) {
    const item = trigger.closest(".accordion-item");
    const panelId = trigger.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!item || !panel) return;

    const nextOpen = trigger.getAttribute("aria-expanded") !== "true";
    trigger.setAttribute("aria-expanded", String(nextOpen));
    panel.hidden = !nextOpen;
    item.classList.toggle("is-open", nextOpen);

    const stateBadge = trigger.querySelector(".accordion-state");
    if (stateBadge) {
      stateBadge.textContent = nextOpen ? "열림" : "닫힘";
    }

    const questionText = trigger.querySelector(".accordion-question")?.textContent.trim()
      || trigger.textContent.trim();
    updateStatus(questionText, nextOpen);
  }

  container.addEventListener("click", (event) => {
    const trigger = event.target.closest(".accordion-trigger");
    if (!trigger || !container.contains(trigger)) return;
    toggleItem(trigger);
  });

  container.addEventListener("keydown", (event) => {
    const trigger = event.target.closest(".accordion-trigger");
    if (!trigger || !container.contains(trigger)) return;

    const currentIndex = triggers.indexOf(trigger);
    let nextIndex = -1;

    if (event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % triggers.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + triggers.length) % triggers.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = triggers.length - 1;
    }

    if (nextIndex === -1) return;

    event.preventDefault();
    triggers[nextIndex].focus();
  });

  updateStatus("", false);
}

document.querySelectorAll('[data-component="accordion"]').forEach(initAccordion);

// ---------- 컴포넌트 C: 재사용 모달 다이얼로그 컨트롤러 ----------

function createModalController(modalElement, options = {}) {
  const dialog = modalElement.querySelector('[role="dialog"]');
  const focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(", ");

  let lastFocusedElement = null;

  function isOpen() {
    return modalElement.hidden === false;
  }

  function getFocusableElements() {
    return Array.from(dialog.querySelectorAll(focusableSelector)).filter(
      (element) => element.offsetParent !== null || element === document.activeElement
    );
  }

  function open(triggerElement) {
    lastFocusedElement = triggerElement || document.activeElement;
    modalElement.hidden = false;
    modalElement.classList.add("is-open");
    document.body.classList.add("is-modal-open");

    const closeButton = dialog.querySelector(".modal-close");
    const firstFocusable = closeButton || getFocusableElements()[0] || dialog.querySelector("h2");
    if (firstFocusable) {
      firstFocusable.focus();
    }
  }

  function close() {
    if (!isOpen()) return;

    modalElement.hidden = true;
    modalElement.classList.remove("is-open");
    document.body.classList.remove("is-modal-open");

    const fallbackTarget = typeof options.resolveFallbackFocus === "function"
      ? options.resolveFallbackFocus()
      : null;

    if (lastFocusedElement && lastFocusedElement.isConnected) {
      lastFocusedElement.focus();
    } else if (fallbackTarget) {
      fallbackTarget.focus();
    }

    lastFocusedElement = null;
  }

  modalElement.addEventListener("click", (event) => {
    if (event.target === modalElement || event.target.closest("[data-modal-close]")) {
      close();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!isOpen()) return;

    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = getFocusableElements();
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey) {
      if (document.activeElement === first || !dialog.contains(document.activeElement)) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
  });

  return { open, close, isOpen };
}

// ---------- 단계별 제보 흐름 ----------

const flowStepNames = ["물건 정보", "장소·연락", "제보 확인"];
const flowDateLabels = {
  lost: "잃어버린 날짜",
  found: "주운 날짜"
};
const flowBuildingLabels = {
  lost: "잃어버린 건물",
  found: "주운 건물"
};
const flowPlaceLabels = {
  lost: "잃어버린 상세 장소",
  found: "주운 상세 장소"
};
const flowTotalSteps = flowStepNames.length;

let flowStep = 0;
let isFlowSubmitting = false;

const flowStart = document.querySelector("#flowStart");
const flowPanel = document.querySelector("#flowPanel");
const flowForm = document.querySelector("#flowForm");
const flowProgress = document.querySelector("#flowProgress");
const flowStepItems = document.querySelectorAll(".flow-steps li");
const flowSections = document.querySelectorAll(".flow-step");
const flowTypeGroup = document.querySelector("#flowTypeGroup");
const flowCategory = document.querySelector("#flowCategory");
const flowItem = document.querySelector("#flowItem");
const flowItemCount = document.querySelector("#flowItemCount");
const flowBuilding = document.querySelector("#flowBuilding");
const flowBuildingLabel = document.querySelector("#flowBuildingLabel");
const flowPlace = document.querySelector("#flowPlace");
const flowPlaceLabel = document.querySelector("#flowPlaceLabel");
const flowDate = document.querySelector("#flowDate");
const flowDateLabel = document.querySelector("#flowDateLabel");
const flowKeepField = document.querySelector("#flowKeepField");
const flowKeep = document.querySelector("#flowKeep");
const flowFoundRadio = document.querySelector('input[name="flowType"][value="found"]');
const flowEmail = document.querySelector("#flowEmail");
const flowSubmit = document.querySelector("#flowSubmit");
const flowSubmitStatus = document.querySelector("#flowSubmitStatus");
const flowSummary = document.querySelector("#flowSummary");
const flowDoneSummary = document.querySelector("#flowDoneSummary");
const flowDoneMessage = document.querySelector("#flowDoneMessage");
const flowDoneListLink = document.querySelector("#flowDoneListLink");
const draftStatus = document.querySelector("#draft-status");
const draftDiscard = document.querySelector("#draft-discard");
const flowRestartTop = document.querySelector("#flowRestartTop");

const allowedFlowTypes = ["lost", "found"];
const allowedFlowCategories = Array.from(flowCategory.options).map((option) => option.value).filter(Boolean);
const allowedFlowBuildings = Array.from(flowBuilding.options).map((option) => option.value).filter(Boolean);
const allowedFlowKeeps = Array.from(flowKeep.options).map((option) => option.value).filter(Boolean);

function padNumber(number) {
  return String(number).padStart(2, "0");
}

function getToday() {
  const now = new Date();
  return `${now.getFullYear()}-${padNumber(now.getMonth() + 1)}-${padNumber(now.getDate())}`;
}

function getFlowValues() {
  const checkedType = flowForm.querySelector('input[name="flowType"]:checked');
  const type = checkedType === null ? "" : checkedType.value;

  return {
    type,
    category: flowCategory.value,
    item: flowItem.value.trim(),
    building: flowBuilding.value,
    place: flowPlace.value.trim(),
    date: flowDate.value,
    keep: type === "found" ? flowKeep.value : "",
    email: flowEmail.value.trim()
  };
}

function getDraftValues() {
  return {
    ...getFlowValues(),
    step: flowStep
  };
}

function hasDraftInput(draft) {
  return Boolean(
    draft.type
    || draft.category
    || draft.item
    || draft.building
    || draft.place
    || draft.date
    || draft.keep
    || draft.email
  );
}

function clearDraft() {
  try {
    sessionStorage.removeItem(draftKey);
  } catch {}
  draftDiscard.hidden = true;
  draftStatus.textContent = "";
}

function saveDraft() {
  if (flowStep < 1 || flowStep > flowTotalSteps) {
    return;
  }
  const draft = getDraftValues();
  if (!hasDraftInput(draft)) {
    clearDraft();
    return;
  }
  try {
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
    const savedMessage = "작성 내용을 임시 보관했어요.";
    if (draftStatus.textContent !== savedMessage) {
      draftStatus.textContent = savedMessage;
    }
  } catch {
    draftStatus.textContent = "작성 내용을 임시 보관하지 못했어요. 새로고침하면 작성 내용이 사라질 수 있어요.";
  }
}

function readDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey));
    if (!draft || typeof draft !== "object" || typeof draft.item !== "string") {
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

function restoreDraft() {
  const draft = readDraft();
  if (!draft) {
    return;
  }

  const validType = typeof draft.type === "string" && allowedFlowTypes.includes(draft.type)
    ? draft.type
    : "";
  const validCategory = typeof draft.category === "string" && allowedFlowCategories.includes(draft.category)
    ? draft.category
    : "";
  const validItem = draft.item.trim().slice(0, itemInfoLimit);
  const validBuilding = typeof draft.building === "string" && allowedFlowBuildings.includes(draft.building)
    ? draft.building
    : "";
  const validPlace = typeof draft.place === "string"
    ? draft.place.trim().slice(0, itemInfoLimit)
    : "";
  const validDate = typeof draft.date === "string"
    && isoDatePattern.test(draft.date)
    && draft.date <= getToday()
    ? draft.date
    : "";
  const validKeep = validType === "found"
    && typeof draft.keep === "string"
    && allowedFlowKeeps.includes(draft.keep)
    ? draft.keep
    : "";
  const validEmail = typeof draft.email === "string" ? draft.email.trim() : "";

  const normalizedDraft = {
    type: validType,
    category: validCategory,
    item: validItem,
    building: validBuilding,
    place: validPlace,
    date: validDate,
    keep: validKeep,
    email: validEmail
  };

  if (!hasDraftInput(normalizedDraft)) {
    return;
  }

  flowPanel.hidden = false;
  flowStart.hidden = true;
  flowDate.max = getToday();

  flowForm.querySelectorAll('input[name="flowType"]').forEach((radio) => {
    radio.checked = radio.value === validType;
  });
  flowCategory.value = validCategory;
  flowItem.value = validItem;
  handleFlowItemInput();
  flowBuilding.value = validBuilding;
  flowPlace.value = validPlace;
  flowDate.value = validDate;
  updateFlowTypeView();
  if (validType === "found") {
    flowKeep.value = validKeep;
  }
  flowEmail.value = validEmail;

  const validStep = Number.isInteger(draft.step) && draft.step >= 1 && draft.step <= flowTotalSteps;
  const step1Ok = checkFlowStep(1).length === 0;
  const step2Ok = checkFlowStep(2).length === 0;
  const step = validStep && draft.step === 3 && step1Ok && step2Ok
    ? 3
    : validStep && draft.step >= 2 && step1Ok
      ? 2
      : 1;

  showFlowStep(step);
  draftStatus.textContent = `작성 내용을 불러왔어요. ${step}단계부터 이어서 작성하세요. 새 제보를 쓰려면 ‘임시 내용 버리고 새로 입력’을 누르세요(완료된 내 제보 목록은 그대로 유지돼요).`;
  draftDiscard.hidden = false;
}

function checkFlowStep(step) {
  const values = getFlowValues();
  const problems = [];

  if (step === 1) {
    if (values.type === "") {
      problems.push({ field: flowTypeGroup, message: "분실인지 습득인지 하나를 골라 주세요." });
    }
    if (values.category === "") {
      problems.push({ field: flowCategory, message: "물건 분류를 목록에서 골라 주세요." });
    }
    if (values.item === "") {
      problems.push({ field: flowItem, message: "물건 특징을 입력해 주세요. 색이나 모양을 적으면 찾기 쉬워요." });
    }
  }

  if (step === 2) {
    if (values.building === "") {
      const buildingMessage = values.type === "found"
        ? "주운 건물을 목록에서 골라 주세요."
        : values.type === "lost"
          ? "잃어버린 건물을 목록에서 골라 주세요."
          : "건물을 목록에서 골라 주세요.";
      problems.push({ field: flowBuilding, message: buildingMessage });
    }
    if (values.date === "") {
      problems.push({ field: flowDate, message: "날짜를 선택해 주세요. 정확히 모르면 가장 가까운 날을 골라 주세요." });
    } else if (values.date > getToday()) {
      problems.push({ field: flowDate, message: "오늘 이후 날짜는 고를 수 없어요. 오늘이나 지난 날짜로 바꿔 주세요." });
    }
    if (values.type === "found" && values.keep === "") {
      problems.push({ field: flowKeep, message: "물건을 맡겨 둔 곳을 골라 주세요." });
    }
    const emailProblem = checkEmail(values.email);
    if (emailProblem !== "") {
      problems.push({ field: flowEmail, message: emailProblem });
    }
  }

  return problems;
}

function clearFlowErrors(root) {
  root.querySelectorAll(".field-error, .step-error").forEach((message) => {
    message.textContent = "";
  });
  root.querySelectorAll(".is-error").forEach((field) => {
    field.classList.remove("is-error");
    field.removeAttribute("aria-invalid");
  });
}

function focusFlowTarget(targetElement, preventScroll = false) {
  if (!targetElement) return;
  const focusTarget = targetElement.tagName === "FIELDSET"
    ? targetElement.querySelector("input:checked") || targetElement.querySelector("input")
    : targetElement;
  if (focusTarget) {
    focusTarget.focus({ preventScroll });
  }
}

function showFlowProblems(section, problems) {
  problems.forEach((problem) => {
    const wrapper = problem.field.closest(".flow-field");

    wrapper.querySelector(".field-error").textContent = problem.message;
    problem.field.classList.add("is-error");
    problem.field.dataset.wasInvalid = "true";
    if (problem.field.tagName !== "FIELDSET") {
      problem.field.setAttribute("aria-invalid", "true");
    }
  });

  section.querySelector(".step-error").textContent =
    `확인이 필요한 항목이 ${problems.length}개 있어요. 아래 오류 안내를 보고 고친 뒤 다시 눌러 주세요.`;

  focusFlowTarget(problems[0].field);
}

function fillSummary(listElement, withEditButtons) {
  const values = getFlowValues();
  const rows = [
    { label: "제보 종류", value: reportTypes[values.type].label, step: 1, fieldId: "flowTypeGroup" },
    { label: "물건 분류", value: values.category, step: 1, fieldId: "flowCategory" },
    { label: "물건 특징", value: values.item, step: 1, fieldId: "flowItem" },
    { label: flowBuildingLabels[values.type], value: values.building, step: 2, fieldId: "flowBuilding" },
    { label: flowPlaceLabels[values.type], value: values.place === "" ? "입력하지 않음" : values.place, step: 2, fieldId: "flowPlace" },
    { label: flowDateLabels[values.type], value: values.date, step: 2, fieldId: "flowDate" }
  ];

  if (values.type === "found") {
    rows.push({ label: "맡겨 둔 곳", value: values.keep, step: 2, fieldId: "flowKeep" });
  }
  rows.push({ label: "이메일", value: values.email, step: 2, fieldId: "flowEmail" });

  renderSummaryRows(listElement, rows, withEditButtons);
}

function showFlowStep(step) {
  flowStep = step;
  flowSections.forEach((section) => {
    section.hidden = Number(section.dataset.step) !== step;
  });

  flowStepItems.forEach((item, index) => {
    item.classList.toggle("is-current", index + 1 === step);
    item.classList.toggle("is-done", index + 1 < step);
    if (index + 1 === step) {
      item.setAttribute("aria-current", "step");
    } else {
      item.removeAttribute("aria-current");
    }
  });

  flowPanel.classList.toggle("is-done", step === 4);
  flowProgress.textContent = step <= flowTotalSteps
    ? `${step} / ${flowTotalSteps} · ${flowStepNames[step - 1]}`
    : "제보 완료";

  if (step === 2) {
    updateFlowTypeView();
  }
  if (step === 3) {
    fillSummary(flowSummary, true);
    flowSubmitStatus.textContent = "";
    flowSubmitStatus.classList.remove("is-pending", "is-error");
  }

  const heading = flowSections[step - 1].querySelector("h3");

  heading.focus({ preventScroll: true });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  flowPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  if (step <= flowTotalSteps) {
    saveDraft();
  }
}

function updateFlowTypeView() {
  const type = getFlowValues().type;
  const showKeep = type === "found";

  flowBuildingLabel.innerHTML = `${type === "" ? "건물" : flowBuildingLabels[type]} <span class="required">(필수)</span>`;
  flowPlaceLabel.textContent = `${type === "" ? "상세 장소" : flowPlaceLabels[type]} (선택)`;
  flowDateLabel.innerHTML = `${type === "" ? "날짜" : flowDateLabels[type]} <span class="required">(필수)</span>`;
  flowKeepField.hidden = !showKeep;
  flowKeep.disabled = !showKeep;
  flowFoundRadio.setAttribute("aria-expanded", String(showKeep));
  if (showKeep === false) {
    flowKeep.value = "";
    clearFlowErrors(flowKeepField);
  }
}

function handleFlowStart() {
  flowPanel.hidden = false;
  flowStart.hidden = true;
  flowDate.max = getToday();
  showFlowStep(1);
  focusFlowTarget(flowTypeGroup, true);
}

function openFlowFromShortcut(event) {
  event.preventDefault();
  if (window.location.hash !== "#flow") {
    window.location.hash = "#flow";
  } else {
    updateCurrentNav();
  }

  if (flowPanel.hidden) {
    handleFlowStart();
    return;
  }

  if (flowStep === 4) {
    handleFlowRestart(false);
    return;
  }

  const activeSection = flowSections[flowStep - 1];
  const activeHeading = activeSection ? activeSection.querySelector("h3") : null;
  if (activeHeading) {
    activeHeading.focus({ preventScroll: true });
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  flowPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

function handleFlowNext(event) {
  const step = Number(event.currentTarget.dataset.step);
  const section = flowSections[step - 1];
  const problems = checkFlowStep(step);

  clearFlowErrors(section);
  if (problems.length > 0) {
    showFlowProblems(section, problems);
    return;
  }
  showFlowStep(step + 1);
}

function handleFlowBack(event) {
  const step = Number(event.currentTarget.dataset.step);

  clearFlowErrors(flowSections[step - 1]);
  showFlowStep(step - 1);
}

function handleSummaryEdit(event) {
  const editButton = event.target.closest(".edit-button");

  if (editButton !== null) {
    showFlowStep(Number(editButton.dataset.step));
    if (editButton.dataset.field) {
      focusFlowTarget(document.getElementById(editButton.dataset.field));
    }
  }
}

function handleFlowSubmit(event) {
  event.preventDefault();

  if (isFlowSubmitting === true) {
    return;
  }

  for (let step = 1; step <= 2; step = step + 1) {
    const problems = checkFlowStep(step);

    if (problems.length > 0) {
      showFlowStep(step);
      showFlowProblems(flowSections[step - 1], problems);
      return;
    }
  }

  isFlowSubmitting = true;
  flowForm.setAttribute("aria-busy", "true");
  flowSubmit.disabled = true;
  draftDiscard.disabled = true;
  flowRestartTop.disabled = true;
  flowSubmit.setAttribute("aria-busy", "true");
  flowSubmit.textContent = "제출 중...";
  flowSubmitStatus.classList.remove("is-error");
  flowSubmitStatus.classList.add("is-pending");
  flowSubmitStatus.textContent = "제보를 접수하고 있어요. 잠시만 기다려 주세요.";

  window.setTimeout(finishFlowSubmit, 900);
}

function finishFlowSubmit() {
  isFlowSubmitting = false;
  flowForm.setAttribute("aria-busy", "false");
  flowSubmit.disabled = false;
  draftDiscard.disabled = false;
  flowRestartTop.disabled = false;
  flowSubmit.setAttribute("aria-busy", "false");
  flowSubmit.textContent = "제보 완료하기";

  const didFail = Math.random() === 0;

  if (didFail === true) {
    flowSubmitStatus.classList.remove("is-pending");
    flowSubmitStatus.classList.add("is-error");
    flowSubmitStatus.textContent = "일시적인 연결 문제가 생겼어요. 입력하신 내용은 그대로 남아 있으니 ‘제보 완료하기’를 다시 눌러 주세요.";
    return;
  }

  flowSubmitStatus.classList.remove("is-pending", "is-error");
  flowSubmitStatus.textContent = "";

  const values = getFlowValues();

  reportCount = reportCount + 1;
  const reportId = `LF-${String(reportCount).padStart(3, "0")}`;

  myReports.unshift({
    id: reportId,
    type: values.type,
    typeLabel: reportTypes[values.type].label,
    category: values.category,
    item: values.item,
    building: values.building,
    place: values.place,
    dateLabel: flowDateLabels[values.type],
    date: values.date,
    keep: values.keep,
    email: values.email,
    status: "active",
    createdAt: new Date().toISOString()
  });

  if (!saveMyReports()) {
    myReports.shift();
    reportCount = reportCount - 1;
    flowSubmitStatus.classList.remove("is-pending");
    flowSubmitStatus.classList.add("is-error");
    flowSubmitStatus.textContent = "제보를 저장하지 못했어요. 입력하신 내용은 그대로 남아 있어요. 다시 시도해 주세요.";
    return;
  }

  flowDoneMessage.textContent =
    `접수번호 ${reportId} · ${makeReportMessage(reportTypes[values.type].label, values.email, reportCount)}`;
  fillSummary(flowDoneSummary, false);

  clearDraft();
  if (currentFilter === "cancelled") {
    setReportFilter("active");
  }
  renderMyReportsList();
  showFlowStep(4);
}

function handleFlowRestart(showRestartMessage = false) {
  if (isFlowSubmitting === true) {
    return;
  }
  clearDraft();
  flowForm.reset();
  clearFlowErrors(flowForm);
  flowForm.querySelectorAll("[data-was-invalid]").forEach((field) => {
    delete field.dataset.wasInvalid;
  });
  flowItemCount.textContent = `0 / ${itemInfoLimit}`;
  flowItemCount.classList.remove("is-near-limit");
  flowItem.closest(".flow-field").classList.remove("is-valid");
  flowSummary.textContent = "";
  flowDoneSummary.textContent = "";
  flowDoneMessage.textContent = "";
  isFlowSubmitting = false;
  flowForm.setAttribute("aria-busy", "false");
  flowSubmit.disabled = false;
  draftDiscard.disabled = false;
  flowRestartTop.disabled = false;
  flowSubmit.setAttribute("aria-busy", "false");
  flowSubmit.textContent = "제보 완료하기";
  flowSubmitStatus.textContent = "";
  flowSubmitStatus.classList.remove("is-pending", "is-error");
  updateFlowTypeView();
  showFlowStep(1);
  if (showRestartMessage === true) {
    draftStatus.textContent = "작성 중이던 임시 내용을 비웠어요. 완료된 내 제보 목록은 그대로 남아 있으며, 처음부터 새로 입력할 수 있어요.";
  }
  focusFlowTarget(flowTypeGroup, true);
}

function revalidateFlowField(fieldElement, step) {
  const wrapper = fieldElement.closest(".flow-field");
  const touchedBefore = wrapper.querySelector("[data-was-invalid]") !== null;

  if (touchedBefore === false) {
    return;
  }

  const problems = checkFlowStep(step);
  const problem = problems.find((item) => item.field === fieldElement);

  clearFlowErrors(wrapper);
  if (problem !== undefined) {
    wrapper.querySelector(".field-error").textContent = problem.message;
    problem.field.classList.add("is-error");
    problem.field.dataset.wasInvalid = "true";
    if (problem.field.tagName !== "FIELDSET") {
      problem.field.setAttribute("aria-invalid", "true");
    }
  }
}

function handleFlowFieldChange(event) {
  const wrapper = event.target.closest(".flow-field");
  const section = event.target.closest(".flow-step");

  if (wrapper !== null && section !== null) {
    revalidateFlowField(event.target, Number(section.dataset.step));
  }
  if (section !== null && section.querySelectorAll(".field-error:not(:empty)").length === 0) {
    section.querySelector(".step-error").textContent = "";
  }
  if (event.target.name === "flowType") {
    updateFlowTypeView();
  }
}

function handleFlowItemInput() {
  const currentLength = flowItem.value.length;
  const meetsCondition = flowItem.value.trim().length > 0;
  const nearLimit = currentLength >= itemInfoWarningLength;
  let countText = `${currentLength} / ${itemInfoLimit}`;

  if (meetsCondition) {
    countText = `${countText} · 입력 조건을 충족했습니다.`;
  }
  if (nearLimit) {
    countText = `${countText} · 글자 수 한도에 가까워요`;
  }

  flowItemCount.textContent = countText;
  flowItemCount.classList.toggle("is-near-limit", nearLimit);
  flowItem.closest(".flow-field").classList.toggle("is-valid", meetsCondition);
}

function handleFlowKeydown(event) {
  if (event.key === "Enter" && event.target.tagName === "INPUT" && event.target.type !== "radio") {
    event.preventDefault();
    flowSections[flowStep - 1].querySelector(".primary-button").click();
  }
}

flowStart.addEventListener("click", handleFlowStart);
document.querySelectorAll("#heroStartCta, .sidebar-cta").forEach((link) => {
  link.addEventListener("click", openFlowFromShortcut);
});
flowItem.addEventListener("input", handleFlowItemInput);
flowForm.addEventListener("input", handleFlowFieldChange);
flowForm.addEventListener("change", handleFlowFieldChange);
flowForm.addEventListener("input", saveDraft);
flowForm.addEventListener("change", saveDraft);
flowForm.addEventListener("keydown", handleFlowKeydown);
flowForm.addEventListener("submit", handleFlowSubmit);
flowSummary.addEventListener("click", handleSummaryEdit);
document.querySelectorAll(".flow-next").forEach((button) => {
  button.addEventListener("click", handleFlowNext);
});
document.querySelectorAll(".flow-back").forEach((button) => {
  button.addEventListener("click", handleFlowBack);
});
draftDiscard.addEventListener("click", () => handleFlowRestart(true));
flowRestartTop.addEventListener("click", () => handleFlowRestart(true));
document.querySelector("#flowRestart").addEventListener("click", () => handleFlowRestart(false));

// ---------- 내 제보 목록(데이터 기반 카드 + 상세 모달) ----------

function isValidStoredReport(report) {
  if (!report || typeof report !== "object") return false;
  if (typeof report.id !== "string" || report.id.trim() === "") return false;
  if (!allowedFlowTypes.includes(report.type)) return false;
  if (report.status !== "active" && report.status !== "cancelled") return false;
  if (typeof report.category !== "string" || report.category.trim() === "") return false;
  if (typeof report.item !== "string" || report.item.trim() === "") return false;
  if (typeof report.building !== "string" || report.building.trim() === "") return false;
  if (typeof report.date !== "string") return false;
  if (typeof report.email !== "string") return false;
  return true;
}

function loadMyReports() {
  try {
    const raw = localStorage.getItem(reportsKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidStoredReport).map((report) => ({
      id: report.id.trim(),
      type: report.type,
      typeLabel: typeof report.typeLabel === "string" && report.typeLabel
        ? report.typeLabel
        : reportTypes[report.type].label,
      category: report.category,
      item: report.item.trim().slice(0, itemInfoLimit),
      building: report.building,
      place: typeof report.place === "string" ? report.place.trim().slice(0, itemInfoLimit) : "",
      dateLabel: typeof report.dateLabel === "string" && report.dateLabel
        ? report.dateLabel
        : flowDateLabels[report.type],
      date: report.date,
      keep: report.type === "found" && typeof report.keep === "string" ? report.keep : "",
      email: report.email.trim(),
      status: report.status,
      createdAt: typeof report.createdAt === "string" ? report.createdAt : ""
    }));
  } catch {
    return [];
  }
}

function saveMyReports() {
  try {
    localStorage.setItem(reportsKey, JSON.stringify(myReports));
    return true;
  } catch {
    return false;
  }
}

function getNextReportCount(reports) {
  const maxNumber = reports.reduce((maxCount, report) => {
    const match = /^LF-(\d+)$/.exec(report.id);
    if (!match) return maxCount;
    const num = Number(match[1]);
    return num > maxCount ? num : maxCount;
  }, 0);
  return Math.max(maxNumber, reports.length);
}

let myReports = loadMyReports();
reportCount = getNextReportCount(myReports);
let currentFilter = "all";
let activeModalReportId = "";

const myReportsEmpty = document.querySelector("#myReportsEmpty");
const myReportsHeading = document.querySelector("#myReportsHeading");
const myReportsList = document.querySelector("#myReportsList");
const myReportsStatus = document.querySelector("#myReportsStatus");
const filterButtons = document.querySelectorAll(".filter-button");

const reportDetailModalEl = document.querySelector("#reportDetailModal");
const reportModalStatus = document.querySelector("#reportModalStatus");
const reportModalTitle = document.querySelector("#reportModalTitle");
const reportModalDesc = document.querySelector("#reportModalDesc");
const reportModalSummary = document.querySelector("#reportModalSummary");
const reportModalToggleStatus = document.querySelector("#reportModalToggleStatus");

const reportModal = createModalController(reportDetailModalEl, {
  resolveFallbackFocus: () => {
    const openButton = activeModalReportId
      ? myReportsList.querySelector(`button[data-action="open"][data-id="${activeModalReportId}"]`)
      : null;
    const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');
    return openButton || selectedFilter;
  }
});

// 열린 모바일 메뉴에서 Esc를 누르면 메뉴를 닫습니다. 모달이 열려 있으면 모달이 먼저 처리합니다.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (reportModal.isOpen()) return;
  if (!mainNav.classList.contains("is-open")) return;

  closeMobileNav();
  menuToggle.focus();
});

// 모달 안의 상태 배지와 전환 버튼 문구를 제보 데이터에 맞춥니다.
function syncReportModal(report) {
  const isCancelled = report.status === "cancelled";

  reportModalStatus.textContent = isCancelled ? "취소됨" : "접수됨";
  reportModalStatus.classList.toggle("is-cancelled", isCancelled);
  reportModalTitle.textContent = `${report.id} 제보 상세`;
  reportModalDesc.textContent = `${report.typeLabel} · ${report.category} · ${report.item}`;
  reportModalToggleStatus.textContent = isCancelled ? "취소 되돌리기" : "찾았어요 (제보 취소)";

  const detailRows = [
    { label: "접수번호", value: report.id },
    { label: "접수 일시", value: formatReportDate(report.createdAt) },
    { label: flowBuildingLabels[report.type] || "건물", value: report.building },
    { label: flowPlaceLabels[report.type] || "상세 장소", value: report.place === "" ? "입력하지 않음" : report.place },
    { label: report.dateLabel, value: report.date }
  ];

  if (report.type === "found") {
    detailRows.push({ label: "맡겨 둔 곳", value: report.keep });
  }
  detailRows.push({ label: "이메일", value: report.email });

  renderSummaryRows(reportModalSummary, detailRows, false);
}

function openReportDetailModal(report, triggerButton) {
  activeModalReportId = report.id;
  syncReportModal(report);
  reportModal.open(triggerButton);
}

// 제보 하나를 재사용 카드(li)로 만듭니다.
function createReportCard(report) {
  const isCancelled = report.status === "cancelled";
  const item = document.createElement("li");

  item.className = "report-card";
  item.classList.toggle("is-cancelled", isCancelled);
  item.dataset.reportId = report.id;

  const top = document.createElement("div");
  top.className = "report-card-top";

  const badge = createText("span", "report-status", isCancelled ? "취소됨" : "접수됨");
  const idText = createText("strong", "report-id", report.id);
  const dateEl = createText("time", "report-date", formatReportDate(report.createdAt));
  dateEl.setAttribute("datetime", report.createdAt);
  top.append(badge, idText, dateEl);

  const icon = createText("span", "report-card-icon", "↗");
  icon.setAttribute("aria-hidden", "true");

  const title = createText(
    "h3",
    "report-title",
    `${report.typeLabel} · ${report.category} · ${report.item}`
  );
  const meta = createText(
    "p",
    "report-meta",
    `${report.building} · ${report.dateLabel} ${report.date}`
  );

  const actions = document.createElement("div");
  actions.className = "report-actions";

  const openButton = createText("button", "button secondary-button report-open", "내용 보기");
  openButton.type = "button";
  openButton.dataset.action = "open";
  openButton.dataset.id = report.id;
  openButton.setAttribute("aria-label", `${report.id} 제보 내용 보기`);
  openButton.setAttribute("aria-haspopup", "dialog");

  const toggleButton = createText(
    "button",
    "button text-button report-toggle-cancel",
    isCancelled ? "취소 되돌리기" : "찾았어요 (제보 취소)"
  );
  toggleButton.type = "button";
  toggleButton.dataset.action = "toggle";
  toggleButton.dataset.id = report.id;
  toggleButton.setAttribute(
    "aria-label",
    isCancelled ? `${report.id} 취소 되돌리기` : `${report.id} 찾았어요 (제보 취소)`
  );

  actions.append(openButton, toggleButton);
  item.append(top, icon, title, meta, actions);
  return item;
}

function getVisibleReports() {
  return myReports.filter((report) => {
    if (currentFilter === "all") return true;
    if (currentFilter === "cancelled") return report.status === "cancelled";
    return report.status !== "cancelled";
  });
}

function renderMyReportsList() {
  const visibleReports = getVisibleReports();

  myReportsList.replaceChildren();
  myReportsEmpty.hidden = visibleReports.length !== 0;
  myReportsList.hidden = visibleReports.length === 0;

  const emptyTitle = myReportsEmpty.querySelector("h3");
  const emptyDescription = myReportsEmpty.querySelector("p");
  const emptyAction = myReportsEmpty.querySelector("a");

  if (visibleReports.length === 0) {
    const filtered = myReports.length !== 0;

    emptyTitle.textContent = filtered
      ? "선택한 상태의 제보가 없어요."
      : "아직 등록된 제보가 없어요.";
    emptyDescription.textContent = filtered
      ? "다른 상태를 선택해 보세요."
      : "‘단계별 제보’를 완료하면 여기에서 다시 보거나, 물건을 찾았을 때 취소할 수 있어요.";
    emptyAction.hidden = false;
    emptyAction.textContent = filtered ? "전체 보기" : "제보하러 가기";
    emptyAction.href = filtered ? "#myReports" : "#flow";
  }

  const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');
  const filterName = selectedFilter ? selectedFilter.textContent.trim() : "전체";
  myReportsStatus.textContent = visibleReports.length > 0
    ? `${filterName} 제보 ${visibleReports.length}건이 표시됩니다.`
    : myReports.length > 0
      ? `${filterName} 제보가 없습니다. 다른 상태를 선택해 보세요.`
      : `${filterName} 제보가 없습니다.`;

  visibleReports.forEach((report) => {
    myReportsList.append(createReportCard(report));
  });
}

// 제보 상태를 접수됨 ↔ 취소됨으로 전환하고 목록과 상태 안내를 갱신합니다.
function toggleReportStatus(reportId) {
  const report = myReports.find((item) => item.id === reportId);
  if (!report) return null;

  const previousStatus = report.status;
  const nextStatus = previousStatus === "cancelled" ? "active" : "cancelled";
  report.status = nextStatus;

  if (!saveMyReports()) {
    report.status = previousStatus;
    myReportsStatus.textContent =
      `${report.id} 제보 상태를 저장하지 못했어요. 기존 상태는 그대로 유지되니 잠시 뒤 다시 시도해 주세요.`;
    return null;
  }

  renderMyReportsList();

  const actionNotice = nextStatus === "cancelled"
    ? `${report.id} 제보를 취소했습니다.`
    : `${report.id} 제보 취소를 되돌렸습니다.`;
  myReportsStatus.textContent = `${actionNotice} ${myReportsStatus.textContent}`;

  return report;
}

function setReportFilter(filter) {
  currentFilter = filter;
  filterButtons.forEach((item) => {
    const selected = item.dataset.filter === filter;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setReportFilter(button.dataset.filter);
    renderMyReportsList();
  });
});

// 빈 목록에서는 바로 제보 시작, 필터 결과만 비어 있을 때는 전체 필터로 돌아가고 초점도 맞춥니다.
myReportsEmpty.querySelector("a").addEventListener("click", (event) => {
  if (myReports.length === 0) {
    openFlowFromShortcut(event);
    return;
  }
  if (currentFilter === "all") return;
  event.preventDefault();
  const allButton = document.querySelector('[data-filter="all"]');
  allButton.click();
  allButton.focus();
});

// 카드 목록의 이벤트 위임: data-action 값에 따라 상세 모달 열기 또는 상태 전환을 처리합니다.
function handleMyReportsListClick(event) {
  const button = event.target.closest("button[data-action]");
  if (button === null) return;

  const reportId = button.dataset.id;
  const report = myReports.find((item) => item.id === reportId);
  if (!report) return;

  if (button.dataset.action === "open") {
    openReportDetailModal(report, button);
    return;
  }

  if (button.dataset.action !== "toggle") return;

  toggleReportStatus(reportId);

  const nextButton = myReportsList.querySelector(
    `button[data-action="toggle"][data-id="${reportId}"]`
  );
  const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');
  (nextButton || selectedFilter)?.focus();
}

reportModalToggleStatus.addEventListener("click", () => {
  if (!activeModalReportId) return;
  const updated = toggleReportStatus(activeModalReportId);
  if (updated) {
    syncReportModal(updated);
  }
});

if (flowDoneListLink) {
  flowDoneListLink.addEventListener("click", (event) => {
    event.preventDefault();
    if (window.location.hash !== "#myReports") {
      window.location.hash = "#myReports";
    } else {
      updateCurrentNav();
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector("#myReports").scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start"
    });
    if (myReportsHeading) {
      myReportsHeading.focus({ preventScroll: true });
    }
  });
}

myReportsList.addEventListener("click", handleMyReportsListClick);
renderMyReportsList();
restoreDraft();
