/* ==========================================================================
   Confeitaria Letty — Pet Food | Interatividade Editorial (Desktop & Mobile)
   1. Troca dinâmica de destaque/tema + CTA direto com mensagem pronta
   2. Parallax multicamadas (mouse no desktop + scroll suave no celular) + sombra 1/4
   3. Sequência de 48 frames WebP da cobertura caindo no bolo controlada pelo scroll
   4. Palavra LETTY no rodapé com cobertura escorrendo calibrada no scroll
   5. Redirecionamento inteligente para WhatsApp (mensagem pré-preenchida ou cópia 1-clique)
   ========================================================================== */

(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  /* ------------------------------------------------------------------------
     CONFIGURAÇÃO DO WHATSAPP OFICIAL DA CONFEITARIA LETTY
     - Link curto da bio (sempre funcional hoje): wa.me/message/RJTRWTKMEAOTO1
     - Se preencher WHATSAPP_NUMBER (ex: "5541999999999"), TODOS os botões
       passam a abrir o WhatsApp com ?text=... preenchido nativamente!
     ------------------------------------------------------------------------ */
  const WHATSAPP_SHORT_LINK = "https://wa.me/message/RJTRWTKMEAOTO1";
  let WHATSAPP_NUMBER = ""; // Pode ser preenchido direto na planilha (linha config_whatsapp)!

  // Planilha Google Sheets conectada ao vivo (aba "Cardapio")
  const DEFAULT_SHEET_ID = "1t_O_2i8_E5mhWwpW6_Md9wM3ms2Ngyrc23TgOWeOTYQ";
  const urlParams = new URLSearchParams(window.location.search);
  const GOOGLE_SHEET_ID = (urlParams.get("sheet") || DEFAULT_SHEET_ID).trim();

  function buildWhatsappUrl(message) {
    if (WHATSAPP_NUMBER) {
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    }
    return WHATSAPP_SHORT_LINK;
  }

  const waToast = document.getElementById("waToast");
  let toastTimer = null;

  function showWaToast(title, subtitle) {
    if (!waToast) return;
    const strong = waToast.querySelector("strong");
    const span = waToast.querySelector("span");
    if (strong && title) strong.textContent = title;
    if (span && subtitle) span.textContent = subtitle;
    waToast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      waToast.classList.remove("is-visible");
    }, 4200);
  }

  async function copyMessageSilently(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      // fallback abaixo
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (_) {
      return false;
    }
  }

  function wireWhatsappLinks() {
    document.querySelectorAll("a[data-wa-message]").forEach((link) => {
      const msg = link.dataset.waMessage || "";
      link.href = buildWhatsappUrl(msg);

      if (link.dataset.waBound) return;
      link.dataset.waBound = "1";
      link.addEventListener("click", () => {
        const currentMsg = link.dataset.waMessage || "";
        link.href = buildWhatsappUrl(currentMsg);
        if (!WHATSAPP_NUMBER && currentMsg) {
          copyMessageSilently(currentMsg);
          showWaToast(
            "✓ Mensagem do pedido copiada!",
            "No WhatsApp da Letty, basta tocar em colar e enviar."
          );
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     CONFIGURAÇÃO DOS 4 DESTAQUES DA CONFEITARIA LETTY
     ------------------------------------------------------------------------ */
  const FLAVORS = {
    morango: {
      theme: "morango",
      bigWord: "BOLOS",
      title: "Bolo Espatuladinho Frutas & Beterraba",
      subtitle:
        "Cobertura natural de iogurte com beterraba, morangos frescos e biscoito de aveia — feito para celebrar com segurança.",
      price: "Kits a partir de R$ 59",
      image: "assets/cake_hero_strawberry.webp",
      waMessage:
        "Olá Letty! 🎂 Vi no site o Bolo Espatuladinho Frutas & Beterraba (kits a partir de R$ 59). Gostaria de fazer um orçamento para a festa do meu pet!",
    },
    festa: {
      theme: "festa",
      bigWord: "FESTA",
      title: "Bolo Artístico 2 Andares Personalizado",
      subtitle:
        "Decoração temática sob medida com patinhas naturais, rosetas cremosas e topo de biscoito artesanal para festas inesquecíveis.",
      price: "Personalizado sob medida",
      image: "assets/cake_party_artistic.webp",
      waMessage:
        "Olá Letty! 🎉 Vi no site o Bolo Artístico de 2 Andares Personalizado. Gostaria de consultar valores e temas para a festa do meu pet!",
    },
    panetone: {
      theme: "panetone",
      bigWord: "PANETONE",
      title: "Panetone Pet de Frango ou Alfarroba",
      subtitle:
        "Aproximadamente 120g de massa artesanal macia coberta com aveia em flocos — o queridinho das datas especiais em Curitiba.",
      price: "R$ 36 (~120g)",
      image: "assets/panetone_pet.webp",
      waMessage:
        "Olá Letty! 🎄 Quero encomendar o Panetone Pet (~120g — R$ 36) que vi no site! Sabor (Frango ou Alfarroba): ___ | Quantidade: ___",
    },
    biscoitos: {
      theme: "biscoitos",
      bigWord: "NATURAIS",
      title: "Biscoitos de Beterraba & Spirulina",
      subtitle:
        "Estampados à mão com cores 100% naturais de beterraba e spirulina. Disponíveis em pacotes de 50g ou lembrancinhas.",
      price: "R$ 19 (50g) • R$ 4 lembrancinha",
      image: "assets/biscuits_natural.webp",
      waMessage:
        "Olá Letty! 🦴 Quero pedir os Biscoitos Naturais de Beterraba & Spirulina (pacote 50g R$ 19 / lembrancinhas R$ 4) que vi no site!",
    },
  };

  // Pré-carrega as 4 imagens do Hero para troca instantânea sem piscada
  Object.values(FLAVORS).forEach((f) => {
    const pre = new Image();
    pre.src = f.image;
  });

  /* ------------------------------------------------------------------------
     1. NAVBAR SCROLL STATE
     ------------------------------------------------------------------------ */
  const nav = document.getElementById("siteNav");
  const updateNav = () => {
    nav.classList.toggle("is-scrolled", window.scrollY > 36);
  };
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  /* ------------------------------------------------------------------------
     2. TROCA DE DESTAQUE / TEMA NO HERO (IMAGEM NÍTIDA + FADE SUAVE)
     ------------------------------------------------------------------------ */
  const heroBigWord = document.getElementById("heroBigWord");
  const heroTitle = document.getElementById("heroTitle");
  const heroSubtitle = document.getElementById("heroSubtitle");
  const heroPricePill = document.getElementById("heroPricePill");
  const heroProductImg = document.getElementById("heroProductImage");
  const heroDirectCta = document.getElementById("heroDirectCta");
  const flavorButtons = document.querySelectorAll(".flavor-pill");
  let currentFlavorKey = "morango";

  flavorButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.flavor;
      if (!FLAVORS[key] || key === currentFlavorKey) return;
      currentFlavorKey = key;
      const cfg = FLAVORS[key];

      flavorButtons.forEach((b) => {
        const active = b.dataset.flavor === key;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });

      document.body.setAttribute("data-theme", cfg.theme);

      heroBigWord.classList.add("is-switching");
      heroProductImg.classList.add("is-switching");

      setTimeout(() => {
        heroBigWord.textContent = cfg.bigWord;
        heroBigWord.classList.remove("is-switching");

        heroProductImg.src = cfg.image;
        heroProductImg.alt = cfg.title;
        heroProductImg.classList.remove("is-switching");
      }, 170);

      heroTitle.textContent = cfg.title;
      heroSubtitle.textContent = cfg.subtitle;
      heroPricePill.textContent = cfg.price;
      if (heroDirectCta) {
        heroDirectCta.dataset.waMessage = cfg.waMessage;
        heroDirectCta.href = buildWhatsappUrl(cfg.waMessage);
      }
    });
  });

  /* ------------------------------------------------------------------------
     3. PARALLAX MULTICAMADAS (MOUSE NO DESKTOP + SCROLL SUAVE NO CELULAR)
        + SOMBRA DE PROFUNDIDADE A 1/4
     ------------------------------------------------------------------------ */
  const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]"));
  const heroFloorShadow = document.getElementById("heroFloorShadow");
  const depthCards = Array.from(document.querySelectorAll("[data-depth-card]"));

  let targetMX = 0;
  let targetMY = 0;
  let curMX = 0;
  let curMY = 0;

  if (!prefersReduced) {
    if (!isTouchDevice) {
      window.addEventListener(
        "pointermove",
        (e) => {
          targetMX = (e.clientX / window.innerWidth) * 2 - 1;
          targetMY = (e.clientY / window.innerHeight) * 2 - 1;
        },
        { passive: true }
      );
    }

    const animateParallax = (now) => {
      // No celular (sem mouse), cria flutuação sutil ligada ao tempo e ao scroll
      if (isTouchDevice) {
        const scrollShift = Math.min(1.5, window.scrollY / Math.max(1, window.innerHeight));
        targetMX = Math.sin(now * 0.0007) * 0.28;
        targetMY = Math.cos(now * 0.00055) * 0.22 - scrollShift * 0.7;
      }

      curMX += (targetMX - curMX) * 0.08;
      curMY += (targetMY - curMY) * 0.08;

      for (const el of parallaxItems) {
        const depth = parseFloat(el.dataset.parallax || "1");
        const baseRot = parseFloat(el.dataset.baseRot || "0");
        const tx = -curMX * 30 * depth;
        const ty = -curMY * 22 * depth;
        const rot = baseRot + curMX * 4 * depth;
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      if (heroProductImg && heroFloorShadow) {
        const floatY = Math.sin(now * 0.0018) * 4;
        const ptx = curMX * 13;
        const pty = curMY * 8 + floatY;
        heroProductImg.style.transform = `translate3d(${ptx.toFixed(2)}px, ${pty.toFixed(2)}px, 0)`;
        heroFloorShadow.style.transform = `translate3d(${(ptx * 0.25).toFixed(2)}px, ${(pty * 0.2).toFixed(2)}px, 0)`;
      }

      for (const card of depthCards) {
        const prod = card.querySelector(".card-product-layer");
        const shad = card.querySelector(".card-shadow-layer");
        if (!prod || !shad) continue;
        const moveX = curMX * (isTouchDevice ? 8 : 18);
        const moveY = curMY * (isTouchDevice ? 6 : 12);
        prod.style.transform = `translate3d(${moveX.toFixed(2)}px, ${moveY.toFixed(2)}px, 0)`;
        shad.style.transform = `translate3d(${(18 + moveX * 0.25).toFixed(2)}px, ${(24 + moveY * 0.25).toFixed(2)}px, 0) scale(0.96)`;
      }

      requestAnimationFrame(animateParallax);
    };
    requestAnimationFrame(animateParallax);
  }

  /* ------------------------------------------------------------------------
     4. SEQUÊNCIA DE 48 FRAMES CONTROLADA PELA ROLAGEM (COBERTURA CAINDO)
     ------------------------------------------------------------------------ */
  const POUR_TOTAL = 48;
  const pourSection = document.getElementById("cobertura");
  const pourCanvas = document.getElementById("pourCanvas");
  const pourCtx = pourCanvas.getContext("2d");
  const pourProgressFill = document.getElementById("pourProgressFill");
  const pourFrameCounter = document.getElementById("pourFrameCounter");
  const pourHintBadge = document.getElementById("pourHintBadge");
  const pourSteps = Array.from(document.querySelectorAll("#pourSteps .pour-step"));

  const pourFrames = new Array(POUR_TOTAL);
  let lastDrawnPourIdx = -1;

  function drawPourFrame(idx) {
    const safeIdx = Math.max(0, Math.min(POUR_TOTAL - 1, idx));
    const img = pourFrames[safeIdx];
    if (!img || !img.complete || img.naturalWidth === 0) return;
    if (safeIdx === lastDrawnPourIdx) return;
    lastDrawnPourIdx = safeIdx;
    pourCtx.clearRect(0, 0, pourCanvas.width, pourCanvas.height);
    pourCtx.drawImage(img, 0, 0, pourCanvas.width, pourCanvas.height);
  }

  for (let i = 0; i < POUR_TOTAL; i++) {
    const im = new Image();
    im.src = `assets/frames/pour_${String(i).padStart(3, "0")}.webp`;
    if (i === 0) {
      im.onload = () => drawPourFrame(0);
    }
    pourFrames[i] = im;
  }

  /* ------------------------------------------------------------------------
     5. RODAPÉ COM PALAVRA "LETTY" COBERTA DE CREME ESCORRENDO NO SCROLL
     ------------------------------------------------------------------------ */
  const footerStage = document.getElementById("footerWordmarkStage");
  const wordmarkDrip = document.getElementById("wordmarkDrip");

  function updateScrollAnimations() {
    if (pourSection) {
      const rect = pourSection.getBoundingClientRect();
      const scrollable = Math.max(1, pourSection.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));

      const frameIdx = Math.round(progress * (POUR_TOTAL - 1));
      drawPourFrame(frameIdx);

      pourProgressFill.style.width = `${(progress * 100).toFixed(1)}%`;
      pourFrameCounter.textContent = `QUADRO ${String(frameIdx + 1).padStart(2, "0")} / ${POUR_TOTAL}`;
      pourHintBadge.style.opacity = progress > 0.08 ? "0" : "1";

      const activeStep = progress < 0.34 ? 0 : progress < 0.72 ? 1 : 2;
      pourSteps.forEach((li, i) => li.classList.toggle("is-active", i === activeStep));
    }

    if (footerStage && wordmarkDrip && !prefersReduced) {
      const r = footerStage.getBoundingClientRect();
      const vh = window.innerHeight;
      const startY = vh * 0.96;
      const endY = vh * 0.44;
      const raw = (startY - r.top) / Math.max(1, startY - endY);
      const dripProg = Math.max(0, Math.min(1, raw));
      const eased = dripProg * dripProg * (3 - 2 * dripProg);
      wordmarkDrip.style.setProperty("--drip-pct", `${(eased * 100).toFixed(1)}%`);
    }
  }

  window.addEventListener("scroll", updateScrollAnimations, { passive: true });
  window.addEventListener("resize", updateScrollAnimations, { passive: true });
  updateScrollAnimations();

  /* ------------------------------------------------------------------------
     6. MINI MONTADOR DE KIT FESTA COM PRÉVIA DE MENSAGEM PRONTA
     ------------------------------------------------------------------------ */
  const builderChecks = Array.from(document.querySelectorAll("#builderOptions input[type='checkbox']"));
  const builderCount = document.getElementById("builderCount");
  const builderBtn = document.getElementById("builderWhatsappBtn");
  const builderPreviewText = document.getElementById("builderPreviewText");
  const copyPreviewBtn = document.getElementById("copyPreviewBtn");

  function getBuilderMessage() {
    const chosen = builderChecks.filter((c) => c.checked).map((c) => c.value);
    if (chosen.length === 0) {
      return "Olá Letty! 🐾 Vi o site da Confeitaria Letty e gostaria de montar um kit festa para o meu pet!";
    }
    return `Olá Letty! 🐾 Montei o pedido do meu pet no site com: ${chosen.join(" + ")}. Pode me ajudar com o orçamento e disponibilidade?`;
  }

  function updateBuilder() {
    const chosen = builderChecks.filter((c) => c.checked);
    builderCount.textContent =
      chosen.length === 0
        ? "Selecione pelo menos 1 item"
        : chosen.length === 1
        ? "1 item selecionado"
        : `${chosen.length} itens selecionados`;

    const msg = getBuilderMessage();
    if (builderPreviewText) builderPreviewText.textContent = `"${msg}"`;
    builderBtn.dataset.waMessage = msg;
    builderBtn.href = buildWhatsappUrl(msg);
  }

  builderChecks.forEach((c) => c.addEventListener("change", updateBuilder));
  updateBuilder();

  if (copyPreviewBtn) {
    copyPreviewBtn.addEventListener("click", async () => {
      const ok = await copyMessageSilently(getBuilderMessage());
      if (ok) {
        copyPreviewBtn.textContent = "Copiado ✓";
        showWaToast("✓ Texto copiado!", "Agora é só colar no WhatsApp da Letty.");
        setTimeout(() => {
          copyPreviewBtn.textContent = "Copiar texto";
        }, 2000);
      }
    });
  }

  wireWhatsappLinks();

  /* ------------------------------------------------------------------------
     7. SINCRONIZAÇÃO AO VIVO COM GOOGLE SHEETS (ABA "Cardapio")
        Permite editar preços, textos, número do WhatsApp e pausar itens
        direto pela planilha sem mexer em código!
     ------------------------------------------------------------------------ */
  function parseCsv(csvText) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const ch = csvText[i];
      const next = csvText[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some((v) => v !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      if (row.some((v) => v !== "")) rows.push(row);
    }
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.toLowerCase().trim());
    return rows.slice(1).map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = (r[idx] || "").trim();
      });
      return obj;
    });
  }

  function formatTemplate(tpl, vars) {
    return (tpl || "")
      .replace(/\{preco\}/gi, vars.preco || "")
      .replace(/\{preco_secundario\}/gi, vars.precoSec || "")
      .replace(/\{sabor\}/gi, vars.sabor || "Frango");
  }

  function applySheetData(items) {
    const map = {};
    items.forEach((item) => {
      if (item.id) map[item.id] = item;
    });

    // 1. Número de WhatsApp opcional configurado na planilha
    const cfgWa = map["config_whatsapp"];
    if (cfgWa && cfgWa.preco_texto) {
      const digits = cfgWa.preco_texto.replace(/\D/g, "");
      if (digits.length >= 10) {
        WHATSAPP_NUMBER = digits;
      }
    }

    // 2. Atualiza dados do Hero (sabores conectados)
    const heroBindings = [
      { key: "morango", id: "bolo_morango" },
      { key: "panetone", id: "panetone_pet" },
      { key: "biscoitos", id: "biscoitos_naturais" },
    ];
    heroBindings.forEach(({ key, id }) => {
      const row = map[id];
      if (!row || !FLAVORS[key]) return;
      if (row.titulo) FLAVORS[key].title = row.titulo;
      if (row.descricao) FLAVORS[key].subtitle = row.descricao;
      if (row.preco_texto) {
        FLAVORS[key].price =
          id === "biscoitos_naturais" && row.preco_secundario
            ? `${row.preco_texto} • ${row.preco_secundario} lembrancinha`
            : row.preco_texto;
      }
      if (row.mensagem_whatsapp) {
        FLAVORS[key].waMessage = formatTemplate(row.mensagem_whatsapp, {
          preco: row.preco_texto,
          precoSec: row.preco_secundario,
          sabor: "Frango ou Alfarroba",
        });
      }
    });

    // Reaplica o destaque ativo no Hero caso tenha mudado na planilha
    const activeHero = FLAVORS[currentFlavorKey];
    if (activeHero) {
      heroTitle.textContent = activeHero.title;
      heroSubtitle.textContent = activeHero.subtitle;
      heroPricePill.textContent = activeHero.price;
      if (heroDirectCta) {
        heroDirectCta.dataset.waMessage = activeHero.waMessage;
        heroDirectCta.href = buildWhatsappUrl(activeHero.waMessage);
      }
    }

    // 3. Atualiza cada card do Cardápio e sua visibilidade (ativo = SIM / NAO)
    document.querySelectorAll("[data-product-id]").forEach((card) => {
      const id = card.dataset.productId;
      const row = map[id];
      if (!row) return;

      const isActive = (row.ativo || "SIM").toUpperCase() !== "NAO";
      card.style.display = isActive ? "" : "none";

      const elTitle = card.querySelector('[data-field="titulo"]');
      const elPrice = card.querySelector('[data-field="preco"]');
      const elBadge = card.querySelector('[data-field="etiqueta"]');
      const elDesc = card.querySelector('[data-field="descricao"]');

      if (elTitle && row.titulo) elTitle.textContent = row.titulo;
      if (elPrice && row.preco_texto) elPrice.textContent = row.preco_texto;
      if (elBadge && row.etiqueta) elBadge.textContent = row.etiqueta;
      if (elDesc && row.descricao) elDesc.textContent = row.descricao;

      const waPrimary = card.querySelector('[data-field="wa-primary"]');
      if (waPrimary && row.mensagem_whatsapp) {
        waPrimary.dataset.waMessage = formatTemplate(row.mensagem_whatsapp, {
          preco: row.preco_texto,
          precoSec: row.preco_secundario,
        });
        if (id === "biscoitos_naturais" && row.preco_texto) {
          const sp = waPrimary.querySelector("span");
          if (sp) sp.textContent = `Pedir pacote (${row.preco_texto}) →`;
        }
      }

      const waSec = card.querySelector('[data-field="wa-secondary"]');
      if (waSec && row.preco_secundario) {
        const sp = waSec.querySelector("span");
        if (sp) sp.textContent = `Lembrancinhas (${row.preco_secundario}) →`;
        waSec.dataset.waMessage = `Olá Letty! 🎁 Quero encomendar as Lembrancinhas de Biscoitos Naturais (${row.preco_secundario}/un., mín. 6 un.) que vi no site! Quantidade desejada: ___`;
      }

      const waFrango = card.querySelector('[data-field="wa-frango"]');
      const waAlfarroba = card.querySelector('[data-field="wa-alfarroba"]');
      if (waFrango && row.preco_texto) {
        const sp = waFrango.querySelector("span");
        if (sp) sp.textContent = `Pedir Frango (${row.preco_texto}) →`;
        waFrango.dataset.waMessage = formatTemplate(row.mensagem_whatsapp, {
          preco: row.preco_texto,
          sabor: "Frango",
        });
      }
      if (waAlfarroba && row.preco_texto) {
        const sp = waAlfarroba.querySelector("span");
        if (sp) sp.textContent = `Pedir Alfarroba (${row.preco_texto}) →`;
        waAlfarroba.dataset.waMessage = formatTemplate(row.mensagem_whatsapp, {
          preco: row.preco_texto,
          sabor: "Alfarroba",
        });
      }
    });

    // 4. Atualiza opções do Montador de Kit Festa
    const builderMeta = [
      { id: "bolos_personalizados", icon: "🎂", label: "Bolo Personalizado" },
      { id: "biscoitos_naturais", icon: "🦴", label: "Biscoitos Naturais" },
      { id: "panetone_pet", icon: "🎄", label: "Panetone Pet ~120g" },
    ];
    builderMeta.forEach(({ id, icon, label }) => {
      const row = map[id];
      const opt = document.querySelector(`[data-builder-id="${id}"]`);
      if (!row || !opt) return;
      const isActive = (row.ativo || "SIM").toUpperCase() !== "NAO";
      opt.style.display = isActive ? "" : "none";
      const inp = opt.querySelector("input");
      const sp = opt.querySelector("span");
      if (!isActive && inp) inp.checked = false;
      if (row.preco_texto && inp && sp) {
        const txt = `${label} (${row.preco_texto})`;
        inp.value = txt;
        sp.textContent = `${icon} ${txt}`;
      }
    });

    updateBuilder();
    wireWhatsappLinks();
  }

  async function syncFromGoogleSheet() {
    if (!GOOGLE_SHEET_ID) return;
    const endpoint = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=Cardapio&_t=${Date.now()}`;
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) return;
      const text = await res.text();
      // Se a planilha ainda estiver privada, o Google redireciona para página HTML de login
      if (!text || text.trim().startsWith("<!DOCTYPE") || text.trim().startsWith("<html")) {
        return;
      }
      const parsed = parseCsv(text);
      if (parsed.length > 0) {
        applySheetData(parsed);
      }
    } catch (_) {
      // Fallback silencioso: mantém o cardápio padrão sem erro visual
    }
  }

  syncFromGoogleSheet();
})();
