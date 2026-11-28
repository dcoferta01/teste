/* =============================================================================
   CALCULADORA DE IMPORTAÇÃO: regras e cálculo
   -----------------------------------------------------------------------------
   Se as regras mudarem, edite só os blocos REGRAS e ESTADOS abaixo.
   ============================================================================= */
(function () {
  "use strict";

  var REGRAS = {
    vigencia: "2026",
    limiteRemessa: 50,       // US$: até aqui, Imposto de Importação reduzido
    iiAteLimite: 0.20,       // 20% até US$ 50 (Remessa Conforme)
    iiAcima: 0.60,           // 60% acima de US$ 50 (e fora do programa)
    descontoRemessa: 20,     // US$ 20 de desconto acima de US$ 50 (Remessa Conforme)
    iof: 0.035               // IOF do cartão internacional
  };

  // ICMS por estado (%). O cliente pode trocar o valor na tela.
  var ESTADOS = [
    ["AC", "Acre", 19], ["AL", "Alagoas", 20.5], ["AP", "Amapá", 18], ["AM", "Amazonas", 20],
    ["BA", "Bahia", 20.5], ["CE", "Ceará", 20], ["DF", "Distrito Federal", 20], ["ES", "Espírito Santo", 17],
    ["GO", "Goiás", 19], ["MA", "Maranhão", 23], ["MT", "Mato Grosso", 17], ["MS", "Mato Grosso do Sul", 17],
    ["MG", "Minas Gerais", 18], ["PA", "Pará", 19], ["PB", "Paraíba", 20], ["PR", "Paraná", 19.5],
    ["PE", "Pernambuco", 20.5], ["PI", "Piauí", 22.5], ["RJ", "Rio de Janeiro", 22], ["RN", "Rio Grande do Norte", 20],
    ["RS", "Rio Grande do Sul", 17], ["RO", "Rondônia", 19.5], ["RR", "Roraima", 20], ["SC", "Santa Catarina", 17],
    ["SP", "São Paulo", 18], ["SE", "Sergipe", 20], ["TO", "Tocantins", 20]
  ];

  /* ---------- utilidades ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var usd = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" });
  var pctFmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
  function money(v) { return brl.format(isFinite(v) ? v : 0); }
  function dolar(v) { return usd.format(isFinite(v) ? v : 0); }
  function pct(v) { return (isFinite(v) ? pctFmt.format(v * 100) : "0") + "%"; }
  function num(id) {
    var s = String($(id).value || "").trim().replace(/[^\d.,-]/g, "");
    if (s.indexOf(",") > -1) s = s.replace(/\./g, "").replace(",", ".");
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  function icmsDoEstado(uf) {
    for (var i = 0; i < ESTADOS.length; i++) if (ESTADOS[i][0] === uf) return ESTADOS[i][2];
    return 18;
  }

  /* ---------- o cálculo ---------- */
  function calcular(st) {
    var aduUSD = st.produto + st.frete + st.seguro;
    var aduBRL = aduUSD * st.cotacao;

    var iiUSD, regra;
    if (st.remessa && aduUSD <= REGRAS.limiteRemessa) {
      iiUSD = aduUSD * REGRAS.iiAteLimite;
      regra = "20% (compra até US$ 50 no Remessa Conforme)";
    } else if (st.remessa) {
      iiUSD = Math.max(0, aduUSD * REGRAS.iiAcima - REGRAS.descontoRemessa);
      regra = "60% com desconto de US$ 20 (Remessa Conforme)";
    } else {
      iiUSD = aduUSD * REGRAS.iiAcima;
      regra = "60% sobre tudo (fora do Remessa Conforme)";
    }
    var iiBRL = iiUSD * st.cotacao;

    var a = Math.min(Math.max(st.icms, 0), 99) / 100;
    var baseICMS = (aduBRL + iiBRL) / (1 - a);
    var icmsBRL = baseICMS * a;

    var iofBRL = st.iof ? (aduBRL + iiBRL + icmsBRL) * REGRAS.iof : 0;
    var total = aduBRL + iiBRL + icmsBRL + iofBRL;
    var impostos = iiBRL + icmsBRL + iofBRL;

    return {
      aduUSD: aduUSD, aduBRL: aduBRL, iiUSD: iiUSD, iiBRL: iiBRL, iiTaxa: aduUSD > 0 ? iiUSD / aduUSD : 0, regra: regra,
      baseICMS: baseICMS, icmsBRL: icmsBRL, iofBRL: iofBRL, total: total, impostos: impostos,
      peso: aduBRL > 0 ? impostos / aduBRL : 0,
      unit: total / Math.max(1, st.qtd), unitOrigem: aduBRL / Math.max(1, st.qtd)
    };
  }

  /* ---------- estado e tela ---------- */
  var KEY = "calc-importacao-v1";
  var CAMPOS = ["produto", "frete", "seguro", "qtd", "cotacao", "uf", "icms"];

  function lerEstado() {
    return {
      produto: num("produto"), frete: num("frete"), seguro: num("seguro"),
      qtd: Math.max(1, Math.round(num("qtd")) || 1), cotacao: num("cotacao"),
      uf: $("uf").value, icms: num("icms"),
      remessa: $("remessa").checked, iof: $("iof").checked
    };
  }
  function salvar() {
    try {
      var d = {};
      CAMPOS.forEach(function (id) { d[id] = $(id).value; });
      d.remessa = $("remessa").checked; d.iof = $("iof").checked;
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch (e) {}
  }
  function restaurar() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!d) return false;
      CAMPOS.forEach(function (id) { if (d[id] != null && d[id] !== "") $(id).value = d[id]; });
      if (d.remessa != null) $("remessa").checked = !!d.remessa;
      if (d.iof != null) $("iof").checked = !!d.iof;
      return true;
    } catch (e) { return false; }
  }

  function estado(peso) {
    if (peso < 0.4) return "leve";
    if (peso < 0.8) return "medio";
    return "pesado";
  }
  var ROTULO = { vazio: "Preencha os valores", leve: "Imposto leve", medio: "Imposto moderado", pesado: "Imposto pesado" };

  function atualizar() {
    var st = lerEstado();
    salvar();
    var r = calcular(st);
    var vazio = !(r.aduBRL > 0);
    var est = vazio ? "vazio" : estado(r.peso);
    document.body.dataset.estado = est;

    $("r-total").textContent = money(vazio ? 0 : r.total);
    $("r-unit").textContent = money(vazio ? 0 : r.unit);
    $("r-impostos").textContent = money(vazio ? 0 : r.impostos);
    $("r-peso").textContent = vazio ? "0%" : "+" + pct(r.peso);
    $("status").textContent = ROTULO[est];
    $("mini-unit").textContent = money(vazio ? 0 : r.unit);
    $("mini-total").textContent = money(vazio ? 0 : r.total);
    $("tag-num").textContent = money(vazio ? 0 : r.unit);
    $("tag-sub").textContent = vazio ? "DIGITE OS VALORES" : st.qtd + (st.qtd > 1 ? " UNIDADES" : " UNIDADE") + " · " + ROTULO[est].toUpperCase();

    // detalhamento
    var linhas = [
      ["c1", "Compra + frete + seguro", dolar(r.aduUSD) + " × " + money(st.cotacao).replace(/\s/, " "), r.aduBRL],
      ["c2", "Imposto de Importação", r.regra, r.iiBRL],
      ["c3", "ICMS " + pctFmt.format(st.icms) + "% (" + st.uf + ")", "Base de cálculo: " + money(r.baseICMS), r.icmsBRL],
      ["c4", "IOF do cartão", st.iof ? "3,5% sobre o total em reais" : "Não se aplica (sem cartão internacional)", r.iofBRL]
    ];
    $("detalhe").innerHTML = linhas.map(function (l) {
      return '<li class="' + l[0] + '"><span><i></i><span>' + l[1] + "<small>" + (vazio ? "" : l[2]) + "</small></span></span><b>" + money(vazio ? 0 : l[3]) + "</b></li>";
    }).join("") + '<li class="total"><span>Custo total</span><b>' + money(vazio ? 0 : r.total) + "</b></li>";

    // barra de distribuição
    var partes = [["c1", r.aduBRL], ["c2", r.iiBRL], ["c3", r.icmsBRL], ["c4", r.iofBRL]];
    var soma = r.total || 1;
    $("barra").innerHTML = partes.map(function (x) {
      var w = vazio ? 0 : x[1] / soma * 100;
      return '<span class="' + x[0] + '" style="width:' + w.toFixed(2) + '%" title="' + money(x[1]) + '"></span>';
    }).join("");

    // dicas
    var dicas = [];
    if (!vazio) {
      if (st.cotacao <= 0) dicas.push("Preencha a cotação do dólar para ver os valores em reais.");
      if (st.remessa && r.aduUSD > REGRAS.limiteRemessa && r.aduUSD <= 75) {
        dicas.push("Sua compra passou de US$ 50 por " + dolar(r.aduUSD - REGRAS.limiteRemessa) + ". Dividindo em pedidos de até US$ 50, o Imposto de Importação cai de 60% para 20%.");
      }
      if (!st.remessa) dicas.push("Fora do Remessa Conforme o imposto é 60% sobre tudo. Em lojas certificadas você paga menos.");
      if (st.qtd > 1) dicas.push("Cada unidade saiu por " + money(r.unitOrigem) + " na origem e chega por " + money(r.unit) + ". Use esse valor de chegada como custo na hora de precificar.");
      if (r.aduUSD > 3000) dicas.push("Acima de US$ 3.000 a compra sai do regime simplificado. Neste caso, fale com um despachante.");
    }
    $("dicas").innerHTML = dicas.map(function (d) { return "<li>" + d + "</li>"; }).join("");
    $("dicas-box").hidden = !dicas.length;
  }

  /* ---------- cotação de hoje (sem quebrar se a internet falhar) ---------- */
  function buscarCotacao(silencioso) {
    var info = $("cotacao-info"), btn = $("buscar-cotacao");
    btn.disabled = true; btn.textContent = "Buscando...";
    fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) {
        var v = parseFloat(d && d.USDBRL && d.USDBRL.ask);
        if (!isFinite(v) || v <= 0) throw new Error();
        $("cotacao").value = v.toFixed(2).replace(".", ",");
        info.textContent = "Dólar comercial de hoje. No cartão costuma ser um pouco mais alto.";
        atualizar();
      })
      .catch(function () {
        if (!silencioso) info.textContent = "Não deu para buscar a cotação agora. Digite o valor manualmente.";
      })
      .then(function () { btn.disabled = false; btn.textContent = "Usar a de hoje"; });
  }

  /* ---------- montagem ---------- */
  $("uf").innerHTML = ESTADOS.map(function (e) { return '<option value="' + e[0] + '">' + e[1] + " (" + e[0] + ")</option>"; }).join("");
  $("uf").value = "SP";
  $("icms").value = String(icmsDoEstado("SP")).replace(".", ",");
  document.querySelectorAll("[data-vigencia]").forEach(function (el) { el.textContent = REGRAS.vigencia; });

  var form = $("form");
  form.addEventListener("input", atualizar);
  form.addEventListener("change", function (e) {
    if (e.target.id === "uf") $("icms").value = String(icmsDoEstado(e.target.value)).replace(".", ",");
    atualizar();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  $("buscar-cotacao").addEventListener("click", function () { buscarCotacao(false); });
  $("limpar").addEventListener("click", function () {
    ["produto", "frete", "seguro"].forEach(function (id) { $(id).value = ""; });
    $("qtd").value = "1";
    $("produto").focus();
    atualizar();
  });

  // inclinação 3D dos painéis seguindo o mouse (só computador)
  var fino = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduzido = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (fino && !reduzido) {
    document.querySelectorAll(".tilt").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        el.style.setProperty("--ry", ((x - 0.5) * 4).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - y) * 4).toFixed(2) + "deg");
        el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  // barra fixa some quando o resultado já está na tela
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { document.body.classList.toggle("res-visivel", en[0].isIntersecting); }, { threshold: 0.25 })
      .observe(document.querySelector(".result"));
  }
  $("mini").addEventListener("click", function (e) {
    e.preventDefault();
    document.querySelector(".result").scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
  });

  restaurar();
  atualizar();
  if (!num("cotacao")) buscarCotacao(true);
})();
