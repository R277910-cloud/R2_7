/* =========================================================
   R2 FOOTBALL GAMES
   app.js
   ========================================================= */

"use strict";

/* =========================================================
   GLOBAL STATE
   ========================================================= */

const state = {
  currentPage: "homePage",

  players: {
    one: "",
    two: ""
  },

  selectedGame: null,

  robot: {
    difficulty: "beginner",
    game: null
  },

  friends: [],
  friendRequests: [],
  inbox: [],

  room: {
    code: null,
    joined: false
  },

  settings: {
    sound: true,
    volume: 22,
    difficulty: "beginner"
  },

  lastMatch: null,

  eventWeek: 1,

  playerFilter: "ALL",
  playerSearch: ""
};


/* =========================================================
   HELPERS
   ========================================================= */

const $ = (selector) => document.querySelector(selector);

const $$ = (selector) => document.querySelectorAll(selector);

function escapeHTML(value) {
  if (value === null || value === undefined) return "";

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomCode(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let result = "";

  for (let i = 0; i < length; i++) {
    result += chars[randomNumber(0, chars.length - 1)];
  }

  return result;
}

function showToast(message, type = "normal") {
  const container = $("#toastContainer");

  if (!container) return;

  const toast = document.createElement("div");

  toast.className = `toast toast-${type}`;

  toast.innerHTML = `
    <span class="toast-icon">
      ${type === "success" ? "✅" : type === "error" ? "❌" : "💬"}
    </span>

    <span class="toast-message">
      ${escapeHTML(message)}
    </span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("show");
  }, 10);

  setTimeout(() => {
    toast.classList.remove("show");

    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 2800);
}


/* =========================================================
   LOCAL STORAGE
   ========================================================= */

function saveState() {
  try {
    localStorage.setItem(
      "r2FootballState",
      JSON.stringify(state)
    );
  } catch (error) {
    console.warn("Could not save state:", error);
  }
}

function loadState() {
  try {
    const saved = localStorage.getItem("r2FootballState");

    if (!saved) return;

    const parsed = JSON.parse(saved);

    Object.assign(state, parsed);

    if (!state.players) {
      state.players = {
        one: "",
        two: ""
      };
    }

    if (!state.robot) {
      state.robot = {
        difficulty: "beginner",
        game: null
      };
    }

    if (!state.settings) {
      state.settings = {
        sound: true,
        volume: 22,
        difficulty: "beginner"
      };
    }

  } catch (error) {
    console.warn("Could not load state:", error);
  }
}


/* =========================================================
   PAGE NAVIGATION
   ========================================================= */

function showPage(pageId) {
  const pages = $$(".page");

  pages.forEach((page) => {
    page.classList.remove("active");
  });

  const target = document.getElementById(pageId);

  if (!target) {
    console.warn(`Page not found: ${pageId}`);
    return;
  }

  target.classList.add("active");

  state.currentPage = pageId;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  saveState();

  if (pageId === "friendsPage") {
    renderFriends();
  }

  if (pageId === "inboxPage") {
    renderInbox();
  }

  if (pageId === "playersPage") {
    renderPlayersLibrary();
  }

  if (pageId === "eventsPage") {
    renderEventPlayers(state.eventWeek);
  }

  updateInboxBadge();
}


/* =========================================================
   PLAYER NAMES
   ========================================================= */

function readPlayerNames() {
  const playerOne = $("#playerOneName");
  const playerTwo = $("#playerTwoName");

  if (playerOne) {
    state.players.one = playerOne.value.trim();
  }

  if (playerTwo) {
    state.players.two = playerTwo.value.trim();
  }

  saveState();
}

function restorePlayerNames() {
  const playerOne = $("#playerOneName");
  const playerTwo = $("#playerTwoName");

  if (playerOne) {
    playerOne.value = state.players.one || "";
  }

  if (playerTwo) {
    playerTwo.value = state.players.two || "";
  }
}


/* =========================================================
   FRIEND ID
   ========================================================= */

function getMyFriendId() {
  let id = localStorage.getItem("r2FriendId");

  if (!id) {
    id =
      "R2-" +
      Math.random()
        .toString(36)
        .substring(2, 18)
        .toUpperCase()
        .padEnd(16, "0");

    localStorage.setItem("r2FriendId", id);
  }

  return id;
}

function renderMyFriendId() {
  const element = $("#myFriendId");

  if (!element) return;

  element.textContent = getMyFriendId();
}


/* =========================================================
   FRIENDS
   ========================================================= */

function renderFriends() {
  const container = $("#friendsList");

  if (!container) return;

  if (!state.friends.length) {
    container.innerHTML = `
      <div class="empty-state">
        <span>👥</span>
        <p>لسه مفيش أصدقاء.</p>
      </div>
    `;

    return;
  }

  container.innerHTML = state.friends
    .map((friend, index) => `
      <div class="friend-item">

        <div class="friend-avatar">
          ${escapeHTML(
            (friend.name || "ص").charAt(0).toUpperCase()
          )}
        </div>

        <div class="friend-info">
          <strong>
            ${escapeHTML(friend.name || "صديق")}
          </strong>

          <small>
            ${escapeHTML(friend.id || "")}
          </small>
        </div>

        <button
          class="friend-remove-btn"
          type="button"
          data-remove-friend="${index}"
        >
          حذف
        </button>

      </div>
    `)
    .join("");
}

function sendFriendRequest() {
  const input = $("#friendIdInput");

  if (!input) return;

  const id = input.value.trim().toUpperCase();

  if (!id) {
    showToast("اكتب معرف صاحبك أولًا", "error");
    return;
  }

  if (id === getMyFriendId()) {
    showToast("مينفعش تضيف نفسك 😄", "error");
    return;
  }

  const exists = state.friends.some(
    (friend) => friend.id === id
  );

  if (exists) {
    showToast("الصديق موجود بالفعل", "error");
    return;
  }

  state.inbox.push({
    type: "friend-request",
    id: Date.now(),
    from: id,
    name: "طلب صداقة",
    createdAt: new Date().toISOString()
  });

  saveState();

  input.value = "";

  updateInboxBadge();

  showToast("تم إرسال طلب الصداقة", "success");
}

function removeFriend(index) {
  if (!state.friends[index]) return;

  const friend = state.friends[index];

  state.friends.splice(index, 1);

  saveState();

  renderFriends();

  showToast(
    `تم حذف ${friend.name || "الصديق"}`,
    "success"
  );
}


/* =========================================================
   INBOX
   ========================================================= */

function updateInboxBadge() {
  const badge = $("#inboxBadge");

  if (!badge) return;

  const count = state.inbox.length;

  badge.textContent = count;

  if (count > 0) {
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function renderInbox() {
  const container = $("#inboxList");

  if (!container) return;

  if (!state.inbox.length) {
    container.innerHTML = `
      <div class="empty-state">

        <span>📭</span>

        <h3>
          البريد فاضي
        </h3>

        <p>
          لما يوصلك طلب صداقة هيظهر هنا.
        </p>

      </div>
    `;

    return;
  }

  container.innerHTML = state.inbox
    .map((message, index) => {

      if (message.type === "friend-request") {
        return `
          <div class="inbox-item">

            <div class="inbox-icon">
              👥
            </div>

            <div class="inbox-content">

              <strong>
                طلب صداقة جديد
              </strong>

              <p>
                ${escapeHTML(message.from)}
              </p>

            </div>

            <div class="inbox-actions">

              <button
                type="button"
                class="primary-btn small-btn"
                data-accept-request="${index}"
              >
                قبول
              </button>

              <button
                type="button"
                class="secondary-btn small-btn"
                data-reject-request="${index}"
              >
                رفض
              </button>

            </div>

          </div>
        `;
      }

      return "";
    })
    .join("");
}

function acceptFriendRequest(index) {
  const request = state.inbox[index];

  if (!request) return;

  state.friends.push({
    id: request.from,
    name: "صديق جديد"
  });

  state.inbox.splice(index, 1);

  saveState();

  renderInbox();
  updateInboxBadge();

  showToast("تم قبول طلب الصداقة 🎉", "success");
}

function rejectFriendRequest(index) {
  if (!state.inbox[index]) return;

  state.inbox.splice(index, 1);

  saveState();

  renderInbox();
  updateInboxBadge();

  showToast("تم رفض الطلب", "success");
}


/* =========================================================
   SETTINGS
   ========================================================= */

function loadSettingsUI() {
  const soundToggle = $("#soundToggle");
  const volumeSlider = $("#volumeSlider");
  const difficultySelect = $("#difficultySelect");

  if (soundToggle) {
    soundToggle.checked = state.settings.sound;
  }

  if (volumeSlider) {
    volumeSlider.value = state.settings.volume;
  }

  if (difficultySelect) {
    difficultySelect.value =
      state.settings.difficulty;
  }
}

function updateSettings() {
  const soundToggle = $("#soundToggle");
  const volumeSlider = $("#volumeSlider");
  const difficultySelect = $("#difficultySelect");

  if (soundToggle) {
    state.settings.sound = soundToggle.checked;
  }

  if (volumeSlider) {
    state.settings.volume = Number(volumeSlider.value);
  }

  if (difficultySelect) {
    state.settings.difficulty =
      difficultySelect.value;

    state.robot.difficulty =
      difficultySelect.value;
  }

  saveState();

  showToast("تم حفظ الإعدادات", "success");
}


/* =========================================================
   ROBOT
   ========================================================= */

function selectRobotDifficulty(difficulty) {
  state.robot.difficulty = difficulty;
  state.settings.difficulty = difficulty;

  $$(".difficulty-tile").forEach((tile) => {
    tile.classList.remove("selected");

    if (
      tile.dataset.difficulty === difficulty
    ) {
      tile.classList.add("selected");
    }
  });

  saveState();

  showToast(
    `تم اختيار مستوى ${getDifficultyName(difficulty)}`,
    "success"
  );
}

function getDifficultyName(value) {
  const names = {
    beginner: "مبتدئ",
    amateur: "هاوي",
    "semi-pro": "نصف محترف",
    pro: "محترف",
    "world-class": "عالمي",
    legendary: "أسطوري"
  };

  return names[value] || value;
}

function startRobotGame(game) {
  state.robot.game = game;
  state.selectedGame = game;

  readPlayerNames();

  if (!state.players.one) {
    showToast("اكتب اسمك الأول قبل اللعب", "error");
    showPage("homePage");

    const input = $("#playerOneName");

    if (input) {
      input.focus();
    }

    return;
  }

  startGame(game, true);
}


/* =========================================================
   GAME START
   ========================================================= */

function startGame(game, againstRobot = false) {
  readPlayerNames();

  if (!state.players.one) {
    showToast("اكتب اسم اللاعب الأول", "error");

    const input = $("#playerOneName");

    if (input) {
      input.focus();
    }

    return;
  }

  if (!againstRobot && !state.players.two) {
    showToast("اكتب اسم اللاعب الثاني", "error");

    const input = $("#playerTwoName");

    if (input) {
      input.focus();
    }

    return;
  }

  state.selectedGame = game;

  if (againstRobot) {
    state.players.two =
      `🤖 روبوت - ${getDifficultyName(
        state.robot.difficulty
      )}`;
  }

  saveState();

  showPage("gamePage");

  renderGame(game);
}


/* =========================================================
   GAME PAGE
   ========================================================= */

function renderGame(game) {
  const title = $("#gameTitle");
  const budget = $("#gameBudget");
  const content = $("#gameContent");

  if (!title || !budget || !content) return;

  const gameInfo = {
    promax: {
      title: "🔨 مزاد برو ماكس",
      budget: "💰 500M"
    },

    five: {
      title: "🏟️ الملعب الخماسي",
      budget: "💰 250M"
    },

    deal: {
      title: "📦 DEAL OR NO DEAL",
      budget: "💰 300M"
    }
  };

  const info =
    gameInfo[game] || gameInfo.promax;

  title.textContent = info.title;
  budget.textContent = info.budget;

  if (game === "promax") {
    renderProMaxGame(content);
  }

  if (game === "five") {
    renderFiveGame(content);
  }

  if (game === "deal") {
    renderDealGame(content);
  }
}


/* =========================================================
   PRO MAX
   ========================================================= */

function renderProMaxGame(container) {
  container.innerHTML = `

    <div class="game-intro card">

      <div class="game-intro-icon">
        🔨
      </div>

      <div>

        <span class="mini-label">
          PRO MAX AUCTION
        </span>

        <h2>
          مزاد برو ماكس
        </h2>

        <p>
          ابنِ فريقك من 11 لاعبًا
          واكسب المزاد.
        </p>

      </div>

    </div>


    <div class="auction-board card">

      <div class="auction-player">

        <div class="auction-player-avatar">
          ⚽
        </div>

        <div>

          <span class="player-position">
            ST
          </span>

          <h3>
            نجم الهجوم
          </h3>

          <p>
            لاعب أساسي في المزاد
          </p>

        </div>

      </div>


      <div class="auction-price">
        <span>
          السعر الحالي
        </span>

        <strong id="auctionPrice">
          25M
        </strong>
      </div>


      <div class="auction-actions">

        <button
          type="button"
          class="primary-btn"
          id="bidBtn"
        >
          🔨 زايد 5M
        </button>

        <button
          type="button"
          class="secondary-btn"
          id="passBtn"
        >
          تمرير
        </button>

      </div>

    </div>


    <div class="game-info-grid">

      <div class="card">

        <span>👤</span>

        <strong>
          ${escapeHTML(state.players.one)}
        </strong>

        <small>
          اللاعب الأول
        </small>

      </div>


      <div class="card">

        <span>👤</span>

        <strong>
          ${escapeHTML(state.players.two)}
        </strong>

        <small>
          اللاعب الثاني
        </small>

      </div>

    </div>


    <button
      type="button"
      class="primary-btn big-btn"
      id="finishGameBtn"
    >
      إنهاء المباراة
    </button>
  `;

  let price = 25;

  const priceElement = $("#auctionPrice");

  const bidButton = $("#bidBtn");

  if (bidButton) {
    bidButton.addEventListener("click", () => {
      price += 5;

      if (price > 100) {
        price = 100;
      }

      priceElement.textContent =
        `${price}M`;

      showToast(
        `السعر أصبح ${price}M`,
        "success"
      );
    });
  }

  const passButton = $("#passBtn");

  if (passButton) {
    passButton.addEventListener("click", () => {
      showToast("تم تمرير اللاعب");
    });
  }

  const finishButton =
    $("#finishGameBtn");

  if (finishButton) {
    finishButton.addEventListener(
      "click",
      finishGame
    );
  }
}


/* =========================================================
   FIVE A SIDE
   ========================================================= */

function renderFiveGame(container) {
  container.innerHTML = `

    <div class="game-intro card">

      <div class="game-intro-icon">
        🏟️
      </div>

      <div>

        <span class="mini-label">
          5 A SIDE
        </span>

        <h2>
          الملعب الخماسي
        </h2>

        <p>
          اختار 5 لاعبين وابنِ تشكيلتك.
        </p>

      </div>

    </div>


    <div class="five-formation card">

      <div class="pitch">

        <div class="pitch-player pitch-gk">
          🧤
          <small>GK</small>
        </div>

        <div class="pitch-player pitch-def">
          🛡️
          <small>DEF</small>
        </div>

        <div class="pitch-player pitch-cm">
          ⚽
          <small>CM</small>
        </div>

        <div class="pitch-player pitch-cam">
          ⭐
          <small>CAM</small>
        </div>

        <div class="pitch-player pitch-st">
          🔥
          <small>ST</small>
        </div>

      </div>

    </div>


    <div class="card">

      <h3>
        اختار خطتك
      </h3>

      <div class="formation-options">

        <button
          type="button"
          class="formation-option active"
        >
          1-2-1
        </button>

        <button
          type="button"
          class="formation-option"
        >
          1-1-2
        </button>

        <button
          type="button"
          class="formation-option"
        >
          2-1-1
        </button>

      </div>

    </div>


    <button
      type="button"
      class="primary-btn big-btn"
      id="finishGameBtn"
    >
      ⚽ ابدأ المباراة
    </button>
  `;

  $$(".formation-option").forEach(
    (button) => {
      button.addEventListener(
        "click",
        () => {

          $$(".formation-option")
            .forEach((item) =>
              item.classList.remove(
                "active"
              )
            );

          button.classList.add("active");
        }
      );
    }
  );

  $("#finishGameBtn")?.addEventListener(
    "click",
    finishGame
  );
}


/* =========================================================
   DEAL OR NO DEAL
   ========================================================= */

function renderDealGame(container) {
  const boxes = Array.from(
    { length: 10 },
    (_, index) => index + 1
  );

  container.innerHTML = `

    <div class="game-intro card">

      <div class="game-intro-icon">
        📦
      </div>

      <div>

        <span class="mini-label">
          DEAL OR NO DEAL
        </span>

        <h2>
          اختار البوكس
        </h2>

        <p>
          كل بوكس مخبي لاعب.
          اختار بحذر!
        </p>

      </div>

    </div>


    <div class="deal-boxes">

      ${boxes.map(number => `
        <button
          type="button"
          class="deal-box"
          data-box="${number}"
        >
          <span>📦</span>
          <strong>
            ${number}
          </strong>
        </button>
      `).join("")}

    </div>


    <div
      id="dealResult"
      class="card deal-result"
    >

      <span>
        🎁
      </span>

      <h3>
        اختار بوكس
      </h3>

      <p>
        مستني اختيارك...
      </p>

    </div>


    <button
      type="button"
      class="primary-btn big-btn"
      id="finishGameBtn"
    >
      إنهاء التحدي
    </button>
  `;

  $$(".deal-box").forEach(
    (box) => {

      box.addEventListener(
        "click",
        () => {

          $$(".deal-box").forEach(
            (item) => {
              item.classList.remove(
                "selected"
              );
            }
          );

          box.classList.add("selected");

          const result =
            $("#dealResult");

          const players = [
            "⭐ نجم أسطوري",
            "🔥 مهاجم قوي",
            "🧤 حارس عالمي",
            "⚡ جناح سريع",
            "🎯 صانع ألعاب"
          ];

          const player =
            players[
              randomNumber(
                0,
                players.length - 1
              )
            ];

          result.innerHTML = `
            <span>
              🎉
            </span>

            <h3>
              البوكس رقم ${box.dataset.box}
            </h3>

            <p>
              اللاعب: <strong>
                ${player}
              </strong>
            </p>
          `;

          showToast(
            "تم فتح البوكس 🎉",
            "success"
          );
        }
      );
    }
  );

  $("#finishGameBtn")?.addEventListener(
    "click",
    finishGame
  );
}


/* =========================================================
   FINISH GAME
   ========================================================= */

function finishGame() {
  const scoreOne =
    randomNumber(1, 5);

  const scoreTwo =
    randomNumber(0, 4);

  state.lastMatch = {
    game: state.selectedGame,
    playerOne: state.players.one,
    playerTwo: state.players.two,
    scoreOne,
    scoreTwo,
    date: new Date().toISOString()
  };

  saveState();

  renderLastMatch();

  showToast(
    "انتهت المباراة 🎉",
    "success"
  );

  showPage("homePage");
}

function renderLastMatch() {
  const section =
    $("#lastMatchSection");

  const container =
    $("#lastMatchCard");

  if (!section || !container) {
    return;
  }

  if (!state.lastMatch) {
    section.classList.add("hidden");
    return;
  }

  const match =
    state.lastMatch;

  section.classList.remove("hidden");

  container.innerHTML = `
    <div class="last-match-card card">

      <div class="last-match-team">

        <span>👤</span>

        <strong>
          ${escapeHTML(match.playerOne)}
        </strong>

      </div>

      <div class="last-match-score">

        <strong>
          ${match.scoreOne}
        </strong>

        <span>
          -
        </span>

        <strong>
          ${match.scoreTwo}
        </strong>

      </div>

      <div class="last-match-team">

        <span>👤</span>

        <strong>
          ${escapeHTML(match.playerTwo)}
        </strong>

      </div>

    </div>
  `;
}


/* =========================================================
   EVENTS
   ========================================================= */

function renderEventPlayers(week = 1) {
  const container =
    $("#eventPlayers");

  if (!container) return;

  state.eventWeek = week;

  const players = [
    {
      name: "نجم الدوري",
      position: "ST",
      rating: 92,
      icon: "🔥"
    },

    {
      name: "صانع اللعب",
      position: "CAM",
      rating: 90,
      icon: "⭐"
    },

    {
      name: "الجناح السريع",
      position: "RW",
      rating: 88,
      icon: "⚡"
    },

    {
      name: "قلب الدفاع",
      position: "DEF",
      rating: 89,
      icon: "🛡️"
    }
  ];

  if (week !== 1) {
    container.innerHTML = `
      <div class="empty-state card">
        <span>🔒</span>
        <h3>الأسبوع ده لسه مقفول</h3>
        <p>تابع الأحداث عشان تعرف موعد فتحه.</p>
      </div>
    `;

    return;
  }

  container.innerHTML = `
    <div class="event-player-grid">

      ${players.map(player => `
        <article class="event-player-card card">

          <div class="event-player-icon">
            ${player.icon}
          </div>

          <span class="player-position">
            ${player.position}
          </span>

          <h3>
            ${player.name}
          </h3>

          <div class="player-rating">
            ${player.rating}
          </div>

          <button
            type="button"
            class="primary-btn"
            data-event-player="${player.name}"
          >
            عرض اللاعب
          </button>

        </article>
      `).join("")}

    </div>
  `;
}


/* =========================================================
   PLAYER LIBRARY
   ========================================================= */

function getPlayersData() {
  if (
    typeof window.R2_PLAYERS !==
    "undefined" &&
    Array.isArray(window.R2_PLAYERS)
  ) {
    return window.R2_PLAYERS;
  }

  if (
    typeof window.playersData !==
    "undefined" &&
    Array.isArray(window.playersData)
  ) {
    return window.playersData;
  }

  return [
    {
      name: "حارس أسطوري",
      position: "GK",
      rating: 90,
      price: 50
    },

    {
      name: "قلب دفاع قوي",
      position: "DEF",
      rating: 88,
      price: 45
    },

    {
      name: "لاعب وسط",
      position: "CM",
      rating: 87,
      price: 40
    },

    {
      name: "صانع ألعاب",
      position: "CAM",
      rating: 91,
      price: 60
    },

    {
      name: "جناح يمين",
      position: "RW",
      rating: 89,
      price: 55
    },

    {
      name: "جناح شمال",
      position: "LW",
      rating: 89,
      price: 55
    },

    {
      name: "مهاجم",
      position: "ST",
      rating: 92,
      price: 70
    }
  ];
}

function renderPlayersLibrary() {
  const container =
    $("#playersLibraryGrid");

  if (!container) return;

  const players =
    getPlayersData();

  const search =
    state.playerSearch
      .trim()
      .toLowerCase();

  const filtered =
    players.filter(player => {

      const matchesSearch =
        !search ||
        String(player.name || "")
          .toLowerCase()
          .includes(search);

      const matchesPosition =
        state.playerFilter === "ALL" ||
        player.position ===
          state.playerFilter;

      return (
        matchesSearch &&
        matchesPosition
      );
    });

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-state card">
        <span>🔎</span>
        <h3>مفيش لاعبين</h3>
        <p>جرب كلمة بحث أو مركز مختلف.</p>
      </div>
    `;

    return;
  }

  container.innerHTML =
    filtered
      .map(player => `
        <article class="player-library-card card">

          <div class="library-player-top">

            <div class="library-player-icon">
              ⚽
            </div>

            <span class="player-rating">
              ${escapeHTML(
                player.rating || 0
              )}
            </span>

          </div>

          <span class="player-position">
            ${escapeHTML(
              player.position || ""
            )}
          </span>

          <h3>
            ${escapeHTML(
              player.name || "لاعب"
            )}
          </h3>

          <div class="player-price">
            💰 ${escapeHTML(
              player.price || 0
            )}M
          </div>

        </article>
      `)
      .join("");
}


/* =========================================================
   ONLINE ROOM
   ========================================================= */

function createRoom() {
  const code = randomCode(6);

  state.room.code = code;
  state.room.joined = true;

  saveState();

  renderRoomStatus();

  showToast(
    `تم إنشاء الغرفة: ${code}`,
    "success"
  );
}

function joinRoom() {
  const input =
    $("#roomCodeInput");

  if (!input) return;

  const code =
    input.value
      .trim()
      .toUpperCase();

  if (code.length !== 6) {
    showToast(
      "كود الغرفة لازم يكون 6 رموز",
      "error"
    );

    return;
  }

  state.room.code = code;
  state.room.joined = true;

  saveState();

  renderRoomStatus();

  showToast(
    `تم الدخول للغرفة ${code}`,
    "success"
  );
}

function renderRoomStatus() {
  const status =
    $("#roomStatus");

  if (!status) return;

  if (!state.room.joined) {
    status.classList.add("hidden");
    status.innerHTML = "";
    return;
  }

  status.classList.remove("hidden");

  status.innerHTML = `
    <div class="room-status-inner">

      <span class="room-status-icon">
        🌐
      </span>

      <div>

        <strong>
          الغرفة جاهزة
        </strong>

        <p>
          كود الغرفة:
          <b>${escapeHTML(
            state.room.code
          )}</b>
        </p>

      </div>

      <button
        type="button"
        class="primary-btn"
        id="copyRoomCodeBtn"
      >
        📋 نسخ الكود
      </button>

    </div>
  `;

  $("#copyRoomCodeBtn")
    ?.addEventListener(
      "click",
      () => {

        copyText(
          state.room.code
        );

        showToast(
          "تم نسخ كود الغرفة",
          "success"
        );
      }
    );
}


/* =========================================================
   COPY
   ========================================================= */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(
      text
    );
  } catch (error) {

    const textarea =
      document.createElement("textarea");

    textarea.value = text;

    document.body.appendChild(
      textarea
    );

    textarea.select();

    document.execCommand("copy");

    textarea.remove();
  }
}


/* =========================================================
   MODAL
   ========================================================= */

function openModal(content) {
  const modal = $("#modal");
  const body = $("#modalBody");

  if (!modal || !body) return;

  body.innerHTML = content;

  modal.classList.add("active");

  modal.setAttribute(
    "aria-hidden",
    "false"
  );
}

function closeModal() {
  const modal = $("#modal");

  if (!modal) return;

  modal.classList.remove("active");

  modal.setAttribute(
    "aria-hidden",
    "true"
  );
}


/* =========================================================
   EXPLAIN MODAL
   ========================================================= */

function openExplainModal() {
  openModal(`
    <div class="modal-heading">
      <span>📖</span>
      <h2>R2 Football Games</h2>
    </div>

    <p>
      اختار اللعبة اللي تناسبك،
      العب ضد صاحبك أو الروبوت،
      وابنِ أقوى فريق.
    </p>

    <div class="modal-list">

      <div>
        🔨
        <strong>مزاد برو ماكس</strong>
      </div>

      <div>
        🏟️
        <strong>الملعب الخماسي</strong>
      </div>

      <div>
        📦
        <strong>Deal or No Deal</strong>
      </div>

      <div>
        🤖
        <strong>روبوت ذكي</strong>
      </div>

      <div>
        🌐
        <strong>غرف أونلاين</strong>
      </div>

    </div>
  `);
}


/* =========================================================
   EVENTS
   ========================================================= */

function bindEvents() {

  /* ---------------------------------------------
     Navigation buttons
     --------------------------------------------- */

  $$("[data-action]").forEach(
    (button) => {

      button.addEventListener(
        "click",
        () => {

          const action =
            button.dataset.action;

          switch (action) {

            case "home":
              showPage("homePage");
              break;

            case "friends":
              showPage("friendsPage");
              break;

            case "inbox":
              showPage("inboxPage");
              break;

            case "events":
              showPage("eventsPage");
              break;

            case "settings":
              showPage("settingsPage");
              break;

            case "robot":
              showPage("robotPage");
              break;

            case "room":
              showPage("roomPage");
              break;

            case "explain":
              showPage("explainPage");
              break;

            case "players":
              showPage("playersPage");
              break;
          }
        }
      );
    }
  );


  /* ---------------------------------------------
     Game start buttons
     --------------------------------------------- */

  $$("[data-game-start]").forEach(
    (button) => {

      button.addEventListener(
        "click",
        () => {

          startGame(
            button.dataset.gameStart
          );
        }
      );
    }
  );


  /* ---------------------------------------------
     Player name inputs
     --------------------------------------------- */

  $("#playerOneName")
    ?.addEventListener(
      "input",
      readPlayerNames
    );

  $("#playerTwoName")
    ?.addEventListener(
      "input",
      readPlayerNames
    );


  /* ---------------------------------------------
     Friend ID
     --------------------------------------------- */

  $("#copyFriendId")
    ?.addEventListener(
      "click",
      () => {

        copyText(
          getMyFriendId()
        );

        showToast(
          "تم نسخ المعرف",
          "success"
        );
      }
    );

  $("#sendFriendRequest")
    ?.addEventListener(
      "click",
      sendFriendRequest
    );


  /* ---------------------------------------------
     Friends remove
     --------------------------------------------- */

  $("#friendsList")
    ?.addEventListener(
      "click",
      (event) => {

        const button =
          event.target.closest(
            "[data-remove-friend]"
          );

        if (!button) return;

        removeFriend(
          Number(
            button.dataset.removeFriend
          )
        );
      }
    );


  /* ---------------------------------------------
     Inbox
     --------------------------------------------- */

  $("#inboxList")
    ?.addEventListener(
      "click",
      (event) => {

        const accept =
          event.target.closest(
            "[data-accept-request]"
          );

        const reject =
          event.target.closest(
            "[data-reject-request]"
          );

        if (accept) {
          acceptFriendRequest(
            Number(
              accept.dataset.acceptRequest
            )
          );
        }

        if (reject) {
          rejectFriendRequest(
            Number(
              reject.dataset.rejectRequest
            )
          );
        }
      }
    );


  /* ---------------------------------------------
     Settings
     --------------------------------------------- */

  $("#soundToggle")
    ?.addEventListener(
      "change",
      updateSettings
    );

  $("#volumeSlider")
    ?.addEventListener(
      "input",
      updateSettings
    );

  $("#difficultySelect")
    ?.addEventListener(
      "change",
      updateSettings
    );


  /* ---------------------------------------------
     Robot
     --------------------------------------------- */

  $$(".difficulty-tile")
    .forEach(
      (button) => {

        button.addEventListener(
          "click",
          () => {

            selectRobotDifficulty(
              button.dataset.difficulty
            );
          }
        );
      }
    );


  $$(".robot-game-btn")
    .forEach(
      (button) => {

        button.addEventListener(
          "click",
          () => {

            startRobotGame(
              button.dataset.robotGame
            );
          }
        );
      }
    );


  /* ---------------------------------------------
     Rooms
     --------------------------------------------- */

  $("#createRoomBtn")
    ?.addEventListener(
      "click",
      createRoom
    );

  $("#joinRoomBtn")
    ?.addEventListener(
      "click",
      joinRoom
    );


  /* ---------------------------------------------
     Room code input
     --------------------------------------------- */

  $("#roomCodeInput")
    ?.addEventListener(
      "input",
      (event) => {

        event.target.value =
          event.target.value
            .toUpperCase()
            .replace(
              /[^A-Z0-9]/g,
              ""
            );
      }
    );


  /* ---------------------------------------------
     Events weeks
     --------------------------------------------- */

  $$(".week-card")
    .forEach(
      (button) => {

        button.addEventListener(
          "click",
          () => {

            const week =
              Number(
                button.dataset.week
              );

            if (
              button.classList.contains(
                "locked"
              )
            ) {

              showToast(
                "الأسبوع ده لسه مقفول 🔒"
              );

              return;
            }

            $$(".week-card")
              .forEach(
                (item) =>
                  item.classList.remove(
                    "active"
                  )
              );

            button.classList.add(
              "active"
            );

            renderEventPlayers(week);
          }
        );
      }
    );


  /* ---------------------------------------------
     Event player cards
     --------------------------------------------- */

  $("#eventPlayers")
    ?.addEventListener(
      "click",
      (event) => {

        const button =
          event.target.closest(
            "[data-event-player]"
          );

        if (!button) return;

        openModal(`
          <div class="modal-heading">
            <span>⚽</span>

            <h2>
              ${escapeHTML(
                button.dataset.eventPlayer
              )}
            </h2>
          </div>

          <p>
            لاعب متاح ضمن حدث الدوري الإسباني.
          </p>

          <button
            type="button"
            class="primary-btn big-btn"
            data-modal-close
          >
            تمام
          </button>
        `);
      }
    );


  /* ---------------------------------------------
     Player library
     --------------------------------------------- */

  $("#playerSearch")
    ?.addEventListener(
      "input",
      (event) => {

        state.playerSearch =
          event.target.value;

        renderPlayersLibrary();
      }
    );


  $("#positionFilters")
    ?.addEventListener(
      "click",
      (event) => {

        const button =
          event.target.closest(
            "[data-position]"
          );

        if (!button) return;

        state.playerFilter =
          button.dataset.position;

        $$(".filter-btn")
          .forEach(
            (item) =>
              item.classList.remove(
                "active"
              )
          );

        button.classList.add(
          "active"
        );

        renderPlayersLibrary();
      }
    );


  /* ---------------------------------------------
     Modal close
     --------------------------------------------- */

  $$("[data-modal-close]")
    .forEach(
      (element) => {

        element.addEventListener(
          "click",
          closeModal
        );
      }
    );


  /* ---------------------------------------------
     ESC closes modal
     --------------------------------------------- */

  document.addEventListener(
    "keydown",
    (event) => {

      if (event.key === "Escape") {
        closeModal();
      }
    }
  );
}


/* =========================================================
   INITIALIZATION
   ========================================================= */

function init() {

  loadState();

  restorePlayerNames();

  renderMyFriendId();

  loadSettingsUI();

  renderFriends();

  renderInbox();

  renderPlayersLibrary();

  renderEventPlayers(
    state.eventWeek || 1
  );

  renderLastMatch();

  renderRoomStatus();

  updateInboxBadge();

  bindEvents();

  showPage(
    state.currentPage || "homePage"
  );

  console.log(
    "⚽ R2 Football Games loaded successfully!"
  );
}


/* =========================================================
   START APP
   ========================================================= */

if (
  document.readyState === "loading"
) {

  document.addEventListener(
    "DOMContentLoaded",
    init
  );

} else {

  init();

                    }
