(() => {
  const data = window.SHOWCASE_DATA;
  if (!data) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const showToast = (message) => {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
  };

  // 人物概览
  $("#person-facts").innerHTML = data.person.facts
    .map(
      ([label, value]) => `
        <div class="fact">
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
        </div>
      `,
    )
    .join("");
  $("#person-summary").textContent = data.person.summary;

  // 互动采访
  const transcript = $("#interview-transcript");
  const form = $("#interview-form");
  const input = $("#interview-input");
  const sendButton = $("#send-answer");
  const typing = $("#interview-typing");
  const complete = $("#interview-complete");
  const suggested = $("#suggested-answer");
  let turn = 0;
  let answers = [];
  let thinking = false;
  let timer = null;

  const renderInterview = () => {
    const visibleTurns = Math.min(
      turn + 1,
      data.scriptedInterview.length,
    );
    transcript.innerHTML = data.scriptedInterview
      .slice(0, visibleTurns)
      .map((item, index) => {
        const answer = answers[index];
        return `
          <span class="turn-meta">第 ${index + 1} 轮</span>
          <div class="chat-bubble ai">${escapeHtml(item.question)}</div>
          ${
            answer
              ? `<div class="chat-bubble user">${escapeHtml(answer)}</div>`
              : ""
          }
        `;
      })
      .join("");
    window.requestAnimationFrame(() => {
      transcript.scrollTop = transcript.scrollHeight;
    });
    typing.hidden = !thinking;
    const finished = turn >= data.scriptedInterview.length;
    complete.hidden = !finished;
    form.hidden = finished;
    input.disabled = thinking || finished;
    sendButton.disabled = thinking || finished || !input.value.trim();
  };

  const resetInterview = () => {
    window.clearTimeout(timer);
    turn = 0;
    answers = [];
    thinking = false;
    input.value = "";
    complete.hidden = true;
    form.hidden = false;
    renderInterview();
  };

  input.addEventListener("input", () => {
    sendButton.disabled = thinking || !input.value.trim();
  });
  suggested.addEventListener("click", () => {
    const current = data.scriptedInterview[turn];
    if (!current || thinking) return;
    input.value = current.answer;
    input.focus();
    sendButton.disabled = false;
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value || thinking || turn >= data.scriptedInterview.length) return;
    answers.push(value);
    input.value = "";
    thinking = true;
    renderInterview();
    timer = window.setTimeout(() => {
      turn += 1;
      thinking = false;
      renderInterview();
      if (turn < data.scriptedInterview.length) {
        input.focus();
      }
    }, 850);
  });
  $("#restart-interview").addEventListener("click", resetInterview);
  resetInterview();

  // 完整 38 轮采访
  const interviewList = $("#full-interview-list");
  const categoryFor = (number) => {
    if (number <= 9) return "early";
    if (number <= 16 || (number >= 24 && number <= 27)) return "work";
    if ((number >= 17 && number <= 23) || number >= 36) return "family";
    return "now";
  };

  const renderInterviews = (filter = "all") => {
    const visible =
      filter === "all"
        ? data.interviews
        : data.interviews.filter((item) => categoryFor(item.number) === filter);
    interviewList.innerHTML = visible
      .map(
        (item, index) => `
          <details class="qa-item" ${index === 0 ? "open" : ""}>
            <summary>
              <span class="qa-number">Q${String(item.number).padStart(2, "0")}</span>
              <span class="qa-question">${escapeHtml(item.question)}</span>
            </summary>
            <p class="qa-answer">${escapeHtml(item.answer)}</p>
          </details>
        `,
      )
      .join("");
  };
  renderInterviews();
  $$(".archive-filter button").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".archive-filter button").forEach((item) =>
        item.classList.toggle("active", item === button),
      );
      renderInterviews(button.dataset.interviewFilter);
    });
  });

  // 人物关系脑图
  const map = $("#relation-map");
  const svg = $("svg", map);
  const byId = Object.fromEntries(data.memoryGraph.nodes.map((node) => [node.id, node]));
  svg.innerHTML = data.memoryGraph.edges
    .map(([from, to]) => {
      const start = byId[from];
      const end = byId[to];
      return `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" />`;
    })
    .join("");
  map.insertAdjacentHTML(
    "beforeend",
    data.memoryGraph.nodes
      .map((node) => {
        const kindClass =
          node.kind === "人物" ? "" : node.kind === "组织" ? "place" : "event";
        return `
          <button
            type="button"
            class="map-node ${kindClass} ${node.id === "self" ? "self" : ""}"
            style="left:${node.x}%;top:${node.y}%"
            data-node-id="${node.id}"
            aria-label="${escapeHtml(node.kind)}：${escapeHtml(node.label)}"
          >${escapeHtml(node.label)}</button>
        `;
      })
      .join(""),
  );
  const detail = $("#memory-detail");
  const selectNode = (nodeId) => {
    const node = byId[nodeId];
    if (!node) return;
    $$(".map-node", map).forEach((button) =>
      button.classList.toggle("active", button.dataset.nodeId === nodeId),
    );
    detail.innerHTML = `
      <span>${escapeHtml(node.kind)}</span>
      <p><strong>${escapeHtml(node.label)}：</strong>${escapeHtml(node.detail)}</p>
    `;
  };
  $$(".map-node", map).forEach((button) =>
    button.addEventListener("click", () => selectNode(button.dataset.nodeId)),
  );
  selectNode("self");

  $("#timeline").innerHTML = data.timeline
    .map(
      (item) => `
        <article class="timeline-item">
          <div class="timeline-year">${escapeHtml(item.year)}</div>
          <div class="timeline-card">
            <strong>${escapeHtml(item.title)}</strong>
            <p>${escapeHtml(item.detail)}</p>
          </div>
        </article>
      `,
    )
    .join("");

  // 完整书稿阅读器
  const chapterList = $("#chapter-list");
  const chapterSelect = $("#chapter-select");
  const chapterBody = $("#chapter-body");
  let currentChapter = 0;

  chapterList.innerHTML = data.chapters
    .map(
      (chapter, index) => `
        <button class="chapter-item" type="button" data-chapter="${index}">
          <span>${String(chapter.number).padStart(2, "0")}</span>
          <strong>${escapeHtml(chapter.title)}</strong>
        </button>
      `,
    )
    .join("");
  chapterSelect.innerHTML = data.chapters
    .map(
      (chapter, index) =>
        `<option value="${index}">第 ${chapter.number} 章 · ${escapeHtml(chapter.title)}</option>`,
    )
    .join("");

  const renderChapter = (index, shouldScroll = true) => {
    currentChapter = index;
    const chapter = data.chapters[index];
    if (!chapter) return;
    $("#chapter-number").textContent = `第 ${chapter.number} 章`;
    $("#chapter-title").textContent = chapter.title;
    $("#chapter-meta").textContent = `完整正文 · ${chapter.paragraphs.length} 段 · 来源于已确认的采访与人生资料`;
    chapterBody.innerHTML = chapter.paragraphs
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
      .join("");
    $$(".chapter-item", chapterList).forEach((button) =>
      button.classList.toggle("active", Number(button.dataset.chapter) === index),
    );
    chapterSelect.value = String(index);
    if (shouldScroll) {
      $(".book-page").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  $$(".chapter-item", chapterList).forEach((button) =>
    button.addEventListener("click", () =>
      renderChapter(Number(button.dataset.chapter)),
    ),
  );
  chapterSelect.addEventListener("change", () =>
    renderChapter(Number(chapterSelect.value)),
  );
  renderChapter(0, false);

  $$(".font-controls button").forEach((button) => {
    button.addEventListener("click", () => {
      const large = button.id === "font-large";
      chapterBody.classList.toggle("font-large", large);
      $("#font-small").classList.toggle("active", !large);
      $("#font-large").classList.toggle("active", large);
    });
  });
  $("#font-small").classList.add("active");

  // 六段人物影像
  $("#film-grid").innerHTML = data.scenes
    .map(
      (scene) => `
        <article class="film-card">
          <video
            controls
            playsinline
            preload="none"
            data-poster="${scene.poster}"
            aria-label="第 ${scene.number} 段：${escapeHtml(scene.title)}"
          >
            <source src="${scene.video}" type="video/mp4" />
          </video>
          <div class="film-copy">
            <span class="film-number">片段 ${String(scene.number).padStart(2, "0")}</span>
            <h3>${escapeHtml(scene.title)}</h3>
            <blockquote>${escapeHtml(scene.subtitle || scene.narration)}</blockquote>
          </div>
        </article>
      `,
    )
    .join("");

  // 分镜提示词
  $("#storyboard-list").innerHTML = data.scenes
    .map(
      (scene) => `
        <details class="storyboard-item" ${scene.number === 1 ? "open" : ""}>
          <summary>
            <span class="scene-index">${String(scene.number).padStart(2, "0")}</span>
            <span class="storyboard-title">
              <strong>${escapeHtml(scene.title)}</strong>
              <span>${escapeHtml(scene.narration)}</span>
            </span>
            <span class="storyboard-toggle">展开分镜与提示词</span>
          </summary>
          <div class="storyboard-body">
            <div class="storyboard-block">
              <span>旁白与字幕</span>
              <p>${escapeHtml(scene.subtitle || "此片段以画面动作和旧物细节为主。")}</p>
            </div>
            <div class="storyboard-block dark">
              <span>视频模型提示词</span>
              <code>${escapeHtml(scene.prompt)}</code>
            </div>
          </div>
        </details>
      `,
    )
    .join("");

  // 视频封面只在接近视口时加载，避免微信首次打开同时下载全部图片。
  const posterVideos = $$("video[data-poster]");
  if ("IntersectionObserver" in window) {
    const posterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const video = entry.target;
          video.poster = video.dataset.poster || "";
          observer.unobserve(video);
        });
      },
      { rootMargin: "320px 0px" },
    );
    posterVideos.forEach((video) => posterObserver.observe(video));
  } else {
    posterVideos.forEach((video) => {
      video.poster = video.dataset.poster || "";
    });
  }

  // 主视觉与导航
  $("#hero-film-play").addEventListener("click", () => {
    $("#workflow").scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      const video = $("#workflow-video");
      video?.play().catch(() => undefined);
    }, 650);
  });

  const shareUrl = window.location.href.split("#")[0];
  $("#share-button").addEventListener("click", async () => {
    const shareData = {
      title: "《工牌上的名字》AI 回忆录体验",
      text: "从一张旧工牌开始，体验 AI 如何把普通人的一生留成书与影像。",
      url: shareUrl,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(
        `${shareData.title}\n${shareData.text}\n${shareUrl}`,
      );
      showToast("体验链接已复制，可以粘贴到微信发送");
    } catch {
      window.prompt("复制下面的体验链接：", shareUrl);
    }
  });

  const progressBar = $("#read-progress-bar");
  const updateProgress = () => {
    const height =
      document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.width = `${height > 0 ? (window.scrollY / height) * 100 : 0}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();
})();
