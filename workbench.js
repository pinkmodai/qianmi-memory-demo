(() => {
  const data = window.SHOWCASE_DATA;
  if (!data) return;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const viewTitles = {
    overview: "项目总览",
    people: "人物与家人",
    interview: "AI 采访",
    memory: "记忆档案",
    books: "写书",
    studio: "影像制作",
    platform: "平台概况",
  };
  const switchView = (view) => {
    $$(".side-nav button").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === view);
    });
    $$(".wb-view").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.viewPanel === view);
    });
    $("#view-title").textContent = viewTitles[view] || "项目总览";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $$(".side-nav button").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  const metrics = [
    ["访", data.stats.interviewRounds, "轮长篇采访"],
    ["资", data.stats.profileFields, "项人生资料"],
    ["书", data.stats.bookChapters, "章完整书稿"],
    ["字", data.stats.bookWords.toLocaleString(), "字回忆录正文"],
    ["影", data.stats.films, "段人物影像"],
  ];
  $("#overview-metrics").innerHTML = metrics
    .map(
      ([icon, value, label]) => `
        <div class="metric-card">
          <i>${icon}</i>
          <strong>${value}</strong>
          <span>${label}</span>
        </div>
      `,
    )
    .join("");

  const progress = [
    ["人物资料", 100],
    ["采访记录", 100],
    ["记忆档案", 100],
    ["长篇书稿", 100],
    ["人物影像", 100],
  ];
  $("#overview-progress").innerHTML = progress
    .map(
      ([label, value]) => `
        <div class="progress-item">
          <div><span>${label}</span><b>${value}%</b></div>
          <div class="completion-bar"><span style="width:${value}%"></span></div>
        </div>
      `,
    )
    .join("");

  // 人物档案
  $("#wb-person-summary").textContent = data.person.summary;
  $("#wb-person-facts").innerHTML = data.person.facts
    .map(
      ([label, value]) => `
        <div class="profile-fact">
          <span>${esc(label)}</span>
          <strong>${esc(value)}</strong>
        </div>
      `,
    )
    .join("");
  const categories = [
    ["基本信息与讲述范围", "7 / 7"],
    ["家庭与成长背景", "6 / 6"],
    ["童年与少年经历", "6 / 6"],
    ["学习与成长", "5 / 5"],
    ["工作、事业与生计", "6 / 6"],
    ["伴侣与亲密关系", "5 / 5"],
    ["养育、照顾与家庭责任", "5 / 5"],
    ["转折、困难与重要选择", "6 / 6"],
    ["成就、遗憾与价值观", "5 / 5"],
    ["目前的生活", "5 / 5"],
    ["寄语与未讲完的故事", "4 / 4"],
    ["素材与创作偏好", "7 / 7"],
  ];
  $("#wb-profile-categories").innerHTML = categories
    .map(
      ([label, count]) => `
        <div class="category-card">
          <span>${label}</span>
          <b>${count}</b>
        </div>
      `,
    )
    .join("");

  // 采访记录
  const interviewSelect = $("#wb-interview-select");
  const filters = [
    ["all", "全部 38 轮"],
    ["early", "少年与家"],
    ["work", "工作与转折"],
    ["family", "家庭与女儿"],
    ["now", "今天与心愿"],
  ];
  interviewSelect.innerHTML = filters
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join("");
  const interviewCategory = (number) => {
    if (number <= 9) return "early";
    if (number <= 16 || (number >= 24 && number <= 27)) return "work";
    if ((number >= 17 && number <= 23) || number >= 36) return "family";
    return "now";
  };
  const renderInterview = () => {
    const filter = interviewSelect.value;
    const items =
      filter === "all"
        ? data.interviews
        : data.interviews.filter(
            (item) => interviewCategory(item.number) === filter,
          );
    $("#wb-interview-transcript").innerHTML = items
      .map(
        (item) => `
          <article class="wb-turn">
            <span class="wb-turn-label">第 ${item.number} 轮</span>
            <div class="wb-question">${esc(item.question)}</div>
            <div class="wb-answer">${esc(item.answer)}</div>
          </article>
        `,
      )
      .join("");
  };
  interviewSelect.addEventListener("change", renderInterview);
  renderInterview();
  $("#wb-mini-media").innerHTML = data.images.slice(0, 8)
    .map(
      (image) =>
        `<img src="${image.src}" alt="${esc(image.caption)}" loading="lazy" />`,
    )
    .join("");

  // 记忆档案
  const map = $("#wb-relation-map");
  const byId = Object.fromEntries(
    data.memoryGraph.nodes.map((node) => [node.id, node]),
  );
  const lines = data.memoryGraph.edges
    .map(([from, to]) => {
      const start = byId[from];
      const end = byId[to];
      return `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" />`;
    })
    .join("");
  map.innerHTML = `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
    ${data.memoryGraph.nodes
      .map((node) => {
        const kind =
          node.kind === "人物" ? "" : node.kind === "组织" ? "place" : "event";
        return `
          <button
            class="wb-map-node ${node.id === "self" ? "self" : ""} ${kind}"
            type="button"
            data-node="${node.id}"
            style="left:${node.x}%;top:${node.y}%"
          >${esc(node.label)}</button>
        `;
      })
      .join("")}
  `;
  const nodeDetail = $("#wb-node-detail");
  const showNode = (id) => {
    const node = byId[id];
    if (!node) return;
    $$(".wb-map-node", map).forEach((nodeButton) =>
      nodeButton.classList.toggle("active", nodeButton.dataset.node === id),
    );
    nodeDetail.innerHTML = `<b>${esc(node.kind)} · ${esc(node.label)}</b><br />${esc(node.detail)}`;
  };
  $$(".wb-map-node", map).forEach((button) =>
    button.addEventListener("click", () => showNode(button.dataset.node)),
  );
  showNode("self");
  $("#wb-timeline").innerHTML = data.timeline
    .map(
      (item) => `
        <article class="wb-timeline-item">
          <time>${esc(item.year)}</time><strong>${esc(item.title)}</strong>
          <p>${esc(item.detail)}</p>
        </article>
      `,
    )
    .join("");

  // 写书
  const chapterList = $("#wb-chapter-list");
  chapterList.innerHTML = data.chapters
    .map(
      (chapter, index) => `
        <button type="button" data-chapter="${index}">
          <span>${String(chapter.number).padStart(2, "0")}</span>
          <b>${esc(chapter.title)}</b>
        </button>
      `,
    )
    .join("");
  const showChapter = (index) => {
    const chapter = data.chapters[index];
    if (!chapter) return;
    $$("#wb-chapter-list button").forEach((button) =>
      button.classList.toggle("active", Number(button.dataset.chapter) === index),
    );
    $("#wb-chapter-number").textContent = `第 ${chapter.number} 章`;
    $("#wb-chapter-title").textContent = chapter.title;
    $("#wb-chapter-meta").textContent = `完整正文 · ${chapter.paragraphs.length} 段 · 15,000 / 50,000 字长篇教学版`;
    $("#wb-book-body").innerHTML = chapter.paragraphs
      .map((paragraph) => `<p>${esc(paragraph)}</p>`)
      .join("");
  };
  $$("#wb-chapter-list button").forEach((button) =>
    button.addEventListener("click", () =>
      showChapter(Number(button.dataset.chapter)),
    ),
  );
  showChapter(0);

  // 影像
  $("#wb-scene-list").innerHTML = data.scenes
    .map(
      (scene) => `
        <button type="button" data-scene="${scene.number - 1}">
          <span>${String(scene.number).padStart(2, "0")}</span>
          <div>
            <strong>${esc(scene.title)}</strong>
            <small>10 秒 · 人物回忆录</small>
          </div>
        </button>
      `,
    )
    .join("");
  const showScene = (index) => {
    const scene = data.scenes[index];
    if (!scene) return;
    $$("#wb-scene-list button").forEach((button) =>
      button.classList.toggle("active", Number(button.dataset.scene) === index),
    );
    const video = $("#wb-scene-video");
    video.src = scene.video;
    video.poster = scene.poster;
    video.load();
    $("#wb-scene-index").textContent = `片段 ${String(scene.number).padStart(2, "0")}`;
    $("#wb-scene-title").textContent = scene.title;
    $("#wb-scene-narration").textContent = scene.narration;
    $("#wb-scene-subtitle").textContent =
      scene.subtitle || "此片段主要通过动作和旧物细节呈现。";
    $("#wb-scene-prompt").textContent = scene.prompt;
  };
  $$("#wb-scene-list button").forEach((button) =>
    button.addEventListener("click", () =>
      showScene(Number(button.dataset.scene)),
    ),
  );
  showScene(0);
})();
