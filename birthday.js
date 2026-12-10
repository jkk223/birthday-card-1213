"use strict";

const questions = [
  {
    title: "我们聊天结尾\n必须携带的词语是？",
    options: [
      { label: "蒽", reply: "蒽是单独用的谢谢。", dog: "maltese-question" },
      { label: "谢谢", reply: "选对了谢谢。", dog: "golden-cheer" },
      { label: "嗯呢包子", reply: "嗯呢包子完全选错谢谢。", dog: "maltese-hammer" },
    ],
  },
  {
    title: "我们的最长通话时间是？",
    fill: {
      correct: { reply: "答对了谢谢。", dog: "maltese-music" },
      incorrect: { reply: "再想想谢谢。", dog: "golden-angry" },
    },
  },
  {
    title: "我的手机型号是？",
    combination: {
      answer: { series: "17", edition: "pro-max", capacity: "512" },
      correct: { reply: "我认可你对我的了解程度了", dog: "maltese-flowers" },
      incorrect: { reply: "再想想我的尊贵手机型号谢谢", dog: "golden-paws" },
    },
  },
];

const screens = [...document.querySelectorAll(".screen")];
const options = document.querySelector("#options");
const fillForm = document.querySelector("#fill-answer");
const fillInput = document.querySelector("#fill-value");
const fillSubmit = fillForm.querySelector("button");
const combinationForm = document.querySelector("#combination-answer");
const combinationInputs = combinationForm.querySelectorAll('input[type="radio"]');
const combinationSubmit = combinationForm.querySelector("button");
const feedback = document.querySelector("#feedback");
const questionTitle = document.querySelector("#question-title");
const next = document.querySelector("#next");
const giftCards = document.querySelectorAll(".gift-card");
const celebrationDog = document.querySelector(".celebration-dog");
const letterDog = document.querySelector(".letter-dog");
const progressLabel = document.querySelector("#progress-label");
const progressBars = [...document.querySelectorAll(".progress-bars span")];
const answers = new Array(questions.length).fill(null);
const feedbackStickers = new Map();
const feedbackWithPreview = new Set(["golden-angry", "golden-paws"]);
let questionIndex = 0;

function showScreen(id) {
  const current = document.getElementById(id);
  for (const screen of screens) {
    screen.hidden = screen !== current;
  }
  current.querySelector("h1, h2").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function updateAnswer(selectedIndex) {
  answers[questionIndex] = selectedIndex;
  const selected = questions[questionIndex].options[selectedIndex];
  for (const [index, button] of [...options.children].entries()) {
    button.setAttribute("aria-pressed", String(index === selectedIndex));
  }
  showFeedback(selected);
}

function getFeedbackSticker(dog) {
  const existing = feedbackStickers.get(dog);
  if (existing) return existing;

  const asset = "./assets/" + dog;
  const sticker = document.createElement("picture");
  sticker.className = "sticker";
  const webp = document.createElement("source");
  webp.type = "image/webp";
  webp.srcset = asset + ".webp?v=3";
  const image = new Image(68, 68);
  image.alt = "";
  image.fetchPriority = "low";
  if (feedbackWithPreview.has(dog)) {
    sticker.dataset.preview = dog;
    image.addEventListener("load", () => delete sticker.dataset.preview, { once: true });
  }
  image.addEventListener("error", () => feedbackStickers.delete(dog), { once: true });
  sticker.append(webp, image);
  feedbackStickers.set(dog, sticker);
  image.src = asset + ".gif";
  return sticker;
}

function preloadQuestionStickers(index) {
  const question = questions[index];
  if (!question) return;

  const pair = question.fill ?? question.combination;
  const responses = question.options ?? [pair.correct, pair.incorrect];
  for (const response of responses) {
    getFeedbackSticker(response.dog);
  }
}

function showFeedback(response) {
  const sticker = getFeedbackSticker(response.dog);
  sticker.querySelector("img").fetchPriority = "high";
  const reply = document.createElement("p");
  reply.textContent = response.reply;
  feedback.replaceChildren(sticker, reply);
  next.disabled = false;
}

function clearFeedback() {
  feedback.replaceChildren();
  next.disabled = true;
}

function showFillFeedback(value) {
  const answer = value.normalize("NFKC").toLowerCase()
    .replace(/\s+/g, "")
    .replace(/^(?:答案是|大约|大概|约)/, "")
    .replace(/[。.!?]+$/, "")
    .replace(/(?:左右|吧)$/, "");
  const minutes = /^(?:0*277(?:\.0+)?|[二两兩]百七十七|二七七)(?:分[钟鐘]?|minutes?|mins?|m)?$/;
  const hoursAndMinutes = /^(?:0?4|四)(?:小?[时時]|hours?|hrs?|h)(?:37|三十七)(?:分[钟鐘]?|minutes?|mins?|m)?$/;
  const correct = minutes.test(answer) || hoursAndMinutes.test(answer) || /^0?4:37$/.test(answer);
  const responses = questions[questionIndex].fill;
  showFeedback(correct ? responses.correct : responses.incorrect);
}

function showCombinationFeedback(value) {
  const combination = questions[questionIndex].combination;
  const correct = Object.entries(combination.answer).every(([group, answer]) => value[group] === answer);
  showFeedback(correct ? combination.correct : combination.incorrect);
}

function showQuestion(index) {
  questionIndex = index;
  const question = questions[index];
  questionTitle.textContent = question.title;
  progressLabel.textContent = "第 " + (index + 1) + " / " + questions.length + " 题";
  progressBars.forEach((bar, barIndex) => bar.classList.toggle("reached", barIndex <= index));
  options.replaceChildren();
  next.textContent = index === questions.length - 1 ? "继续" : "下一题";
  clearFeedback();

  const saved = answers[index];
  options.hidden = !question.options;
  fillForm.hidden = !question.fill;
  combinationForm.hidden = !question.combination;
  if (question.fill) {
    fillInput.value = saved?.value ?? "";
    fillSubmit.disabled = !fillInput.value.trim();
    if (saved?.submitted) {
      showFillFeedback(saved.value);
    }
  } else if (question.combination) {
    for (const input of combinationInputs) {
      input.checked = saved?.value[input.name] === input.value;
    }
    combinationSubmit.disabled = !combinationForm.checkValidity();
    if (saved?.submitted) {
      showCombinationFeedback(saved.value);
    }
  } else {
    renderOptions(question.options, saved);
  }
  showScreen("quiz-screen");
  preloadQuestionStickers(index);
  preloadQuestionStickers(index + 1);
  celebrationDog.loading = "eager";
}

function renderOptions(questionOptions, saved) {
  questionOptions.forEach((option, optionIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    button.setAttribute("aria-pressed", "false");
    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = String.fromCharCode(65 + optionIndex);
    const label = document.createElement("span");
    label.textContent = option.label;
    button.append(letter, label);
    button.addEventListener("click", () => updateAnswer(optionIndex));
    options.append(button);
  });

  if (saved !== null) {
    updateAnswer(saved);
  }
}

function setGiftRevealed(card, isRevealed) {
  const button = card.querySelector(".gift-front");
  const result = card.querySelector(".gift-back");
  card.classList.toggle("is-revealed", isRevealed);
  button.disabled = isRevealed;
  button.setAttribute("aria-expanded", String(isRevealed));
  result.setAttribute("aria-hidden", String(!isRevealed));
}

window.addEventListener("load", () => {
  preloadQuestionStickers(0);
  for (const dog of feedbackWithPreview) {
    getFeedbackSticker(dog);
  }
}, { once: true });
document.querySelector("#start").addEventListener("click", () => showQuestion(0));
fillInput.addEventListener("input", () => {
  answers[questionIndex] = { value: fillInput.value, submitted: false };
  fillSubmit.disabled = !fillInput.value.trim();
  clearFeedback();
});
fillForm.addEventListener("submit", event => {
  event.preventDefault();
  const value = fillInput.value.trim();
  if (!value) return;
  answers[questionIndex] = { value, submitted: true };
  showFillFeedback(value);
});
combinationForm.addEventListener("change", () => {
  answers[questionIndex] = { value: Object.fromEntries(new FormData(combinationForm)), submitted: false };
  combinationSubmit.disabled = !combinationForm.checkValidity();
  clearFeedback();
});
combinationForm.addEventListener("submit", event => {
  event.preventDefault();
  const value = Object.fromEntries(new FormData(combinationForm));
  answers[questionIndex] = { value, submitted: true };
  showCombinationFeedback(value);
});
document.querySelector("#quiz-back").addEventListener("click", () => {
  if (questionIndex === 0) {
    showScreen("intro-screen");
  } else {
    showQuestion(questionIndex - 1);
  }
});
next.addEventListener("click", () => {
  if (questionIndex + 1 < questions.length) {
    showQuestion(questionIndex + 1);
  } else {
    celebrationDog.fetchPriority = "high";
    showScreen("passed-screen");
    letterDog.loading = "eager";
  }
});
document.querySelector("#claim-gift").addEventListener("click", () => showScreen("closing-screen"));
for (const card of giftCards) {
  card.querySelector(".gift-front").addEventListener("click", () => {
    setGiftRevealed(card, true);
    card.querySelector(".gift-back h3").focus({ preventScroll: true });
    card.scrollIntoView({ block: "nearest" });
  });
}
document.querySelector("#restart").addEventListener("click", () => {
  answers.fill(null);
  giftCards.forEach(card => setGiftRevealed(card, false));
  showScreen("intro-screen");
});
