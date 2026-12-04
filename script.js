
// ================================
// 1. 宣告資料
// ================================

let games = JSON.parse(
    localStorage.getItem("mahjong-games") || "[]"
);

let players = [];

let selectedPlayer = null;

let events = [];

// ================================
// 計分設定
// ================================

const savedSettings = JSON.parse(
    localStorage.getItem("mahjong-settings") || "{}"
);

// 底數，預設 3
let baseScore = Number(savedSettings.baseScore ?? 3);

// 預設台數，預設 1
let defaultTai = Number(savedSettings.defaultTai ?? 1);
let lastEventTai = Number(savedSettings.lastEventTai ?? defaultTai);
// ================================
// 2. 找到 HTML 元素
// ================================

const setupSection = document.getElementById("setup");
const gameSection = document.getElementById("game");

const startButton = document.getElementById("start-game");
// 取得底數與台數輸入欄
const baseInput = document.getElementById("base-score");
const taiInput = document.getElementById("default-tai");

// 載入上次設定
baseInput.value = baseScore;
taiInput.value = defaultTai;
const endButton = document.getElementById("end-game");

const playerList = document.getElementById("player-list");

const modal = document.getElementById("player-modal");
const selectedPlayerName =
    document.getElementById("selected-player-name");

const closeModal = document.getElementById("close-modal");


// ================================
// 3. 開始新對局
// ================================

startButton.addEventListener("click", function () {

    // 讀取這次設定的底數與台數
    baseScore = Number(baseInput.value);
    defaultTai = Number(taiInput.value);

    // 檢查設定是否正確
    if (
        !Number.isSafeInteger(baseScore) ||
        baseScore <= 0 ||
        !Number.isSafeInteger(defaultTai) ||
        defaultTai < 0
    ) {
        alert("底數必須大於 0，台數不能小於 0！");
        return;
    }

    // 保存設定，供下次使用
    localStorage.setItem(
        "mahjong-settings",
        JSON.stringify({
            baseScore: baseScore,
            defaultTai: defaultTai
        })
    );

    const names = [
        document.getElementById("playerA").value.trim(),
        document.getElementById("playerB").value.trim(),
        document.getElementById("playerC").value.trim(),
        document.getElementById("playerD").value.trim()
    ];

    // 檢查姓名是否都有輸入
    if (names.some(name => name === "")) {
        alert("請輸入四位玩家的姓名！");
        return;
    }

    // 建立四位玩家
    players = names.map((name, index) => ({
        id: index,
        name: name,
        balance: 0
    }));


    // 切換畫面
    setupSection.hidden = true;
    gameSection.hidden = false;

    // 顯示玩家
    renderPlayers();

});


// ================================
// 4. 顯示玩家卡片
// ================================

function renderPlayers() {

    playerList.innerHTML = "";

    players.forEach(player => {

        const card = document.createElement("div");

        card.className = "player-card";

        card.innerHTML = `
            <h3>${player.name}</h3>
            <p>${player.balance >= 0 ? "+" : ""}${player.balance}</p>
            <small>點擊進行紀錄</small>
        `;

        card.addEventListener("click", function () {
            openPlayerModal(player);
        });

        playerList.appendChild(card);

    });

}


// ================================
// 5. 開啟玩家操作視窗
// ================================

function openPlayerModal(player) {

    selectedPlayer = player;

    selectedPlayerName.textContent = player.name;

    modal.hidden = false;

}


// ================================
// 6. 關閉玩家操作視窗
// ================================

closeModal.addEventListener("click", function () {

    modal.hidden = true;

});


// ================================
// 7. 選擇紀錄類型
// ================================

const eventForm = document.getElementById("event-form");

document.getElementById("false-win")
    .addEventListener("click", function () {
        showEventForm("false-win");
    });

document.getElementById("self-draw")
    .addEventListener("click", function () {
        showEventForm("self-draw");
    });

document.getElementById("discard-win")
    .addEventListener("click", function () {
        showEventForm("discard-win");
    });


// ================================
// 8. 建立事件輸入表單
// ================================


function showEventForm(type) {

    eventForm.innerHTML = "";

    const others = players.filter(
        player => player.id !== selectedPlayer.id
    );

    const titles = {
        "false-win": "詐胡賠付",
        "self-draw": "自摸收款",
        "discard-win": "胡牌紀錄"
    };

    const form = document.createElement("form");
    form.className = "event-form";

    const heading = document.createElement("h3");
    heading.textContent = titles[type];
    form.appendChild(heading);

    // ===== 台數設定 =====

    let eventTai = lastEventTai;

    const taiLabel = document.createElement("p");
    taiLabel.textContent = "台數：";

    const minusButton = document.createElement("button");
    minusButton.type = "button";
    minusButton.textContent = "－";

    const taiDisplay = document.createElement("strong");
    taiDisplay.textContent = eventTai;

    const plusButton = document.createElement("button");
    plusButton.type = "button";
    plusButton.textContent = "＋";

    taiLabel.append(minusButton, taiDisplay, plusButton);
    form.appendChild(taiLabel);

    // 顯示目前計算金額
    const amountDisplay = document.createElement("p");
    form.appendChild(amountDisplay);

    const paymentInputs = new Map();

    function getDefaultAmount() {
        return baseScore + eventTai;
    }

    function updateAmounts() {

        taiDisplay.textContent = eventTai;

        amountDisplay.textContent =
            `每家預設付款金額：${getDefaultAmount()}`;

        paymentInputs.forEach(input => {
            input.value = getDefaultAmount();
        });
    }

    minusButton.addEventListener("click", function () {
        if (eventTai > 0) {
            eventTai--;
            updateAmounts();
        }
    });

    plusButton.addEventListener("click", function () {
        eventTai++;
        updateAmounts();
    });

    // ===== 建立付款金額輸入欄 =====

    function createPaymentInput(player, container = form) {

        const label = document.createElement("label");
        label.textContent = player.name + " 付款金額";

        const input = document.createElement("input");
        input.type = "number";
        input.min = "1";
        input.step = "1";
        input.required = true;
        input.value = getDefaultAmount();

        label.appendChild(input);
        container.appendChild(label);

        paymentInputs.set(player.id, input);
    }

    // ===== 胡牌：直接點擊放槍者 =====

    let selectedPayer = null;

    if (type === "discard-win") {

        const payerTitle = document.createElement("p");
        payerTitle.textContent = "請點擊放槍者：";
        form.appendChild(payerTitle);

        const payerButtons = document.createElement("div");
        payerButtons.className = "payer-buttons";

        const paymentArea = document.createElement("div");
        form.appendChild(payerButtons);
        form.appendChild(paymentArea);

        others.forEach(player => {

            const button = document.createElement("button");
            button.type = "button";
            button.textContent = player.name;

            button.addEventListener("click", function () {

                selectedPayer = player;

                payerButtons.querySelectorAll("button").forEach(btn => {
                    btn.classList.remove("selected");
                });

                button.classList.add("selected");

                paymentArea.innerHTML = "";
                paymentInputs.clear();

                createPaymentInput(player, paymentArea);
            });

            payerButtons.appendChild(button);
        });

    } else {

        // 自摸、詐胡：三家分別輸入金額
        others.forEach(player => {
            createPaymentInput(player);
        });

    }

    updateAmounts();

    // ===== 確認按鈕 =====

    const submitButton = document.createElement("button");
    submitButton.type = "submit";
    submitButton.textContent = "確認紀錄";

    form.appendChild(submitButton);
    eventForm.appendChild(form);

    // ===== 送出事件 =====

    form.addEventListener("submit", function (e) {

        e.preventDefault();

        if (
            !Number.isSafeInteger(eventTai) ||
            eventTai < 0
        ) {
            alert("台數不能小於 0！");
            return;
        }

        if (type === "discard-win" && !selectedPayer) {
            alert("請先選擇放槍者！");
            return;
        }

        const payers = type === "discard-win"
            ? [selectedPayer]
            : others;

        const payments = [];

        for (const player of payers) {

            const input = paymentInputs.get(player.id);
            const amount = Number(input.value);

            if (!Number.isSafeInteger(amount) || amount <= 0) {
                alert("請輸入正確的正整數金額！");
                return;
            }

            payments.push({
                playerId: player.id,
                amount: amount
            });
        }

        // 記住這次使用的台數
        lastEventTai = eventTai;

        localStorage.setItem(
            "mahjong-settings",
            JSON.stringify({
                baseScore: baseScore,
                defaultTai: defaultTai,
                lastEventTai: lastEventTai
            })
        );

        // 建立事件資料
        const newEvent = {
            id: Date.now() + Math.random(),
            type: type,
            actorId: selectedPlayer.id,
            baseScore: baseScore,
            tai: eventTai,
            payments: payments
        };

        events.push(newEvent);

        recalculateBalances();
        renderPlayers();
        renderEvents();

        modal.hidden = true;
        eventForm.innerHTML = "";
    });

}

// ================================
// 10. 重新計算所有玩家輸贏
// ================================

function recalculateBalances() {

    // 先全部歸零
    players.forEach(player => {
        player.balance = 0;
    });

    // 重新計算每一筆事件
    events.forEach(event => {

        const actor = players.find(
            player => player.id === event.actorId
        );

        if (!actor) return;

        event.payments.forEach(payment => {

            const payer = players.find(
                player => player.id === payment.playerId
            );

            if (!payer) return;

            if (event.type === "false-win") {

                // 詐胡者賠錢
                actor.balance -= payment.amount;
                payer.balance += payment.amount;

            } else {

                // 自摸或胡牌者收錢
                actor.balance += payment.amount;
                payer.balance -= payment.amount;

            }

        });

    });

}


// ================================
// 11. 更新玩家畫面
// ================================

function renderPlayers() {

    playerList.innerHTML = "";

    players.forEach(player => {

        const card = document.createElement("div");
        card.className = "player-card";

        const name = document.createElement("h3");
        name.textContent = player.name;

        const balance = document.createElement("p");

        balance.textContent =
            (player.balance > 0 ? "+" : "") +
            player.balance.toLocaleString("zh-TW");

        balance.style.color =
            player.balance > 0 ? "#16a36a" :
            player.balance < 0 ? "#dc3545" : "#263b53";

        const hint = document.createElement("small");
        hint.textContent = "點擊進行紀錄";

        card.append(name, balance, hint);

        card.addEventListener("click", function () {
            openPlayerModal(player);
        });

        playerList.appendChild(card);

    });

}


// ================================
// 12. 顯示事件紀錄
// ================================

function renderEvents() {

    const list = document.getElementById("event-list");

    list.innerHTML = "";

    if (events.length === 0) {
        list.textContent = "尚無紀錄";
        return;
    }

    const typeNames = {
        "false-win": "詐胡",
        "self-draw": "自摸",
        "discard-win": "胡牌"
    };

    events.forEach(event => {

        const actor = players.find(
            player => player.id === event.actorId
        );

        const item = document.createElement("div");
        item.className = "event-item";

        const title = document.createElement("strong");
        title.textContent =
            (actor ? actor.name : "未知玩家") +
            "｜" + typeNames[event.type];

        item.appendChild(title);

        event.payments.forEach(payment => {

            const payer = players.find(
                player => player.id === payment.playerId
            );

            const detail = document.createElement("p");

            if (event.type === "false-win") {
                detail.textContent =
                    `${actor.name} 賠給 ${payer.name} $${payment.amount}`;
            } else {
                detail.textContent =
                    `${payer.name} 付給 ${actor.name} $${payment.amount}`;
            }

            item.appendChild(detail);

        });

        // 撤銷單筆事件
        const undoButton = document.createElement("button");
        undoButton.textContent = "撤銷這筆";
        undoButton.className = "undo-button";

        undoButton.addEventListener("click", function () {

            if (!confirm("確定要撤銷這筆紀錄嗎？")) {
                return;
            }

            events = events.filter(
                e => e.id !== event.id
            );

            recalculateBalances();
            renderPlayers();
            renderEvents();

        });

        item.appendChild(undoButton);
        list.appendChild(item);

    });

}


// ================================
// 13. 結束對局並保存
// ================================

endButton.addEventListener("click", function () {

    if (events.length === 0) {
        alert("目前沒有任何紀錄，無法結束對局！");
        return;
    }

    const total = players.reduce(
        (sum, player) => sum + player.balance,
        0
    );

    if (total !== 0) {
        alert("戰績計算有誤，四位玩家的總和必須為 0！");
        return;
    }

    const summary = players.map(player => {
        const sign = player.balance > 0 ? "+" : "";
        return `${player.name}：${sign}${player.balance}`;
    }).join("\n");

    const confirmed = confirm(
        "確定要結束這場對局嗎？\n\n" +
        summary +
        "\n\n確認後將保存紀錄。"
    );

    if (!confirmed) return;

    const game = {
        id: Date.now(),
        date: new Date().toISOString(),

        players: players.map(player => ({
            id: player.id,
            name: player.name,
            finalBalance: player.balance
        })),

        events: [...events]
    };

    games.push(game);

    localStorage.setItem(
        "mahjong-games",
        JSON.stringify(games)
    );

    alert("對局已成功保存！");

    // 重設目前對局
    players = [];
    events = [];

    gameSection.hidden = true;
    setupSection.hidden = false;

    renderHistory();

    renderRanking();
});



// ================================
// 14. 顯示歷史對局
// ================================

function renderHistory() {

    const historyList = document.getElementById("history-list");

    historyList.innerHTML = "";

    if (games.length === 0) {
        historyList.textContent = "尚無歷史紀錄";
        return;
    }

    games.slice().reverse().forEach(game => {

        const card = document.createElement("div");
        card.className = "event-item";

        const date = new Date(game.date).toLocaleString("zh-TW");

        const title = document.createElement("h3");
        title.textContent = date;

        card.appendChild(title);

        game.players.forEach(player => {

            const detail = document.createElement("p");

            const sign = player.finalBalance > 0 ? "+" : "";

            detail.textContent =
                `${player.name}：${sign}${player.finalBalance.toLocaleString("zh-TW")}`;

            detail.style.color =
                player.finalBalance > 0 ? "#16a36a" :
                player.finalBalance < 0 ? "#dc3545" : "#64748b";

            card.appendChild(detail);
        });

        const eventCount = document.createElement("small");
        eventCount.textContent = `共 ${game.events.length} 筆事件`;

        card.appendChild(eventCount);

        // 刪除對局按鈕
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "刪除對局";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function () {

            if (!confirm("確定要刪除這場對局嗎？此操作無法復原！")) {
                return;
            }

            games = games.filter(g => g.id !== game.id);

            localStorage.setItem(
                "mahjong-games",
                JSON.stringify(games)
            );

            renderHistory();
            renderRanking();

        });

        card.appendChild(deleteButton);

        historyList.appendChild(card);

    });

}



/* ================================
   15. 計算總排名與玩家統計
================================ */

function renderRanking() {

    const rankingList = document.getElementById("ranking-list");
    const rankingAwards = document.getElementById("ranking-awards");

    rankingList.innerHTML = "";
    rankingAwards.innerHTML = "";

    const ranking = {};

    // 建立所有玩家的統計資料
    games.forEach(game => {

        const playerNames = {};

        game.players.forEach(player => {

            const name = player.name.trim();
            playerNames[player.id] = name;

            if (!ranking[name]) {
                ranking[name] = {
                    name: name,
                    total: 0,
                    games: 0,
                    selfDraws: 0,
                    discards: 0,
                    falseWins: 0
                };
            }

            ranking[name].total += player.finalBalance;
            ranking[name].games++;

        });

        // 統計每場對局的事件
        (game.events || []).forEach(event => {

            const actorName = playerNames[event.actorId];

            // 自摸次數
            if (event.type === "self-draw" && actorName) {
                ranking[actorName].selfDraws++;
            }

            // 詐胡次數
            if (event.type === "false-win" && actorName) {
                ranking[actorName].falseWins++;
            }

            // 放槍次數
            if (event.type === "discard-win") {

                event.payments.forEach(payment => {

                    const payerName = playerNames[payment.playerId];

                    if (payerName) {
                        ranking[payerName].discards++;
                    }

                });

            }

        });

    });

    const playersRanking = Object.values(ranking);

    if (playersRanking.length === 0) {
        rankingList.textContent = "尚無排名資料";
        return;
    }

    // 排名依照總積分排序
    playersRanking.sort((a, b) => b.total - a.total);

    // 找出王者（允許並列）
    function getWinners(key) {

        const max = Math.max(...playersRanking.map(p => p[key]));

        return playersRanking.filter(p => p[key] === max);
    }

    // 顯示王者卡片
    function createAward(title, winners, value, color) {

        const card = document.createElement("div");
        card.className = "award-card";

        const names = winners.map(p => p.name).join("、");

        card.innerHTML = `
            <small>${title}</small>
            <strong>${names}</strong>
            <span style="color:${color}">${value}</span>
        `;

        rankingAwards.appendChild(card);
    }

    // 自摸王
    const selfDrawWinners = getWinners("selfDraws");

    createAward(
        "🔥 自摸王",
        selfDrawWinners,
        selfDrawWinners[0].selfDraws + " 次",
        "#16a36a"
    );

    // 積分王
    const pointWinners = getWinners("total");

    createAward(
        "👑 積分王",
        pointWinners,
        (pointWinners[0].total > 0 ? "+" : "") +
        pointWinners[0].total.toLocaleString("zh-TW"),
        "#2563eb"
    );

    // 詐胡王
    const falseWinWinners = getWinners("falseWins");

    if (falseWinWinners[0].falseWins === 0) {

        const card = document.createElement("div");
        card.className = "award-card";
        card.innerHTML = `
            <small>🤦 詐胡王</small>
            <strong>不錯不錯</strong>
            <span>都還沒詐胡</span>
        `;

        rankingAwards.appendChild(card);

    } else {

        createAward(
            "🤦 詐胡王",
            falseWinWinners,
            falseWinWinners[0].falseWins + " 次",
            "#dc3545"
        );

    }

    // 顯示玩家排名
    playersRanking.forEach((player, index) => {

        const card = document.createElement("div");
        card.className = "ranking-player";

        const medals = ["🥇", "🥈", "🥉"];

        const rank = document.createElement("h3");
        rank.textContent =
            (medals[index] || `第 ${index + 1} 名`) +
            " " + player.name;

        const score = document.createElement("p");

        score.textContent =
            (player.total > 0 ? "+" : "") +
            player.total.toLocaleString("zh-TW");

        score.style.color =
            player.total > 0 ? "#16a36a" :
            player.total < 0 ? "#dc3545" : "#263b53";

        const count = document.createElement("small");
        count.textContent = `參與 ${player.games} 場對局`;

        // 詳細統計
        const detail = document.createElement("div");
        detail.className = "ranking-detail";
        detail.hidden = true;

        detail.innerHTML = `
            <div>
                <span>🔥 自摸</span>
                <strong>${player.selfDraws} 次</strong>
            </div>

            <div>
                <span>🎯 放槍</span>
                <strong>${player.discards} 次</strong>
            </div>

            <div>
                <span>🤦 詐胡</span>
                <strong>${player.falseWins} 次</strong>
            </div>
        `;

        const hint = document.createElement("small");
        hint.className = "ranking-hint";
        hint.textContent = "▼ 點擊查看詳細戰績";

        card.append(rank, score, count, hint, detail);

        // 點擊展開或收起
        function toggleDetail() {
            detail.hidden = !detail.hidden;
            hint.textContent = detail.hidden
                ? "▼ 點擊查看詳細戰績"
                : "▲ 收起詳細戰績";
        }

        card.addEventListener("click", toggleDetail);

        card.tabIndex = 0;
        card.setAttribute("role", "button");

        card.addEventListener("keydown", function(e) {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleDetail();
            }
        });

        rankingList.appendChild(card);

    });

}


// ================================
// 16. 網頁載入時顯示資料
// ================================

renderHistory();
renderRanking();
