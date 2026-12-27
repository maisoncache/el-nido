/* Little Learning
 *
 * The idea came from a question: "I want to make a website — what about?"
 * and the answer "make one that solves a problem for somebody". He decided he
 * wanted to teach people. So this is a teaching website, and the part where he
 * writes his own lessons is the point of it rather than an extra.
 *
 * Everything is stored on this device. Nothing is sent anywhere.
 */
(function () {
  "use strict";

  var KEY = "little-learning.pages.v1";
  var DATA = window.LESSONS || { categories: [], subjects: {} };

  var state = { cat: "science", subject: null, mine: null, view: "grid", draft: null };

  var main = document.getElementById("main");
  var cats = document.getElementById("cats");

  /* ------------------------------------------------------------ utils -- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function toast(msg) {
    var old = document.querySelector(".toast");
    if (old) old.remove();
    var t = el("div", "toast", msg);
    t.setAttribute("role", "status");
    document.body.appendChild(t);
    window.setTimeout(function () { if (t.parentNode) t.remove(); }, 3200);
  }

  /* His pages live here. Anything unreadable is treated as "none yet"
     rather than being allowed to break the whole site. */
  function readPages() {
    try {
      var raw = JSON.parse(window.localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (p) { return p && typeof p.title === "string"; }).map(function (p) {
        return {
          id: String(p.id || ("p" + Date.now())),
          title: String(p.title || "").slice(0, 80),
          cat: String(p.cat || "science"),
          big: String(p.big || "").slice(0, 300),
          facts: (Array.isArray(p.facts) ? p.facts : []).slice(0, 30).map(function (f) { return String(f).slice(0, 600); }),
          weird: (Array.isArray(p.weird) ? p.weird : []).slice(0, 12).map(function (f) { return String(f).slice(0, 600); }),
          source: String(p.source || "").slice(0, 300),
          img: typeof p.img === "string" && p.img.indexOf("data:image/") === 0 ? p.img : "",
          made: Number(p.made) || Date.now()
        };
      });
    } catch (e) { return []; }
  }
  function writePages(list) {
    try { window.localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) {
      toast(e && e.name === "QuotaExceededError"
        ? "There is no room left on this device. Try a smaller picture."
        : "That could not be saved on this device.");
      return false;
    }
  }

  /* ------------------------------------------------------------- tabs -- */

  function renderCats() {
    clear(cats);
    DATA.categories.forEach(function (c) {
      cats.appendChild(tab(c.id, "<" + c.name + ">", false));
    });
    cats.appendChild(tab("mine", "<My Pages>", true));
  }
  function tab(id, label, mine) {
    var b = el("button", "cat" + (mine ? " mine" : ""), label);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", state.cat === id ? "true" : "false");
    b.addEventListener("click", function () {
      state.cat = id; state.subject = null; state.mine = null; state.view = "grid";
      render();
    });
    return b;
  }

  /* ------------------------------------------------------------- grid -- */

  function renderGrid() {
    var grid = el("div", "grid");
    var pages = readPages();

    if (state.cat === "mine") {
      if (!pages.length) {
        var none = el("div", "empty");
        none.appendChild(el("p", "", "You have not written a page yet."));
        none.appendChild(el("p", "", "Pick something you know about and teach it to somebody."));
        main.appendChild(none);
      }
      pages.forEach(function (p) { grid.appendChild(mineBox(p)); });
      grid.appendChild(makeBox());
      main.appendChild(grid);
      return;
    }

    var cat = DATA.categories.filter(function (c) { return c.id === state.cat; })[0];
    if (cat) {
      cat.subjects.forEach(function (key) {
        var s = DATA.subjects[key];
        if (s) grid.appendChild(subjectBox(key, s));
      });
    }
    /* his own pages sit in the category he filed them under, first-class */
    pages.filter(function (p) { return p.cat === state.cat; })
         .forEach(function (p) { grid.appendChild(mineBox(p)); });
    grid.appendChild(makeBox());
    main.appendChild(grid);
  }

  function subjectBox(key, s) {
    var b = el("button", "box");
    b.type = "button";
    b.appendChild(el("span", "ico", s.icon));
    b.appendChild(el("span", "nm", s.title));
    b.appendChild(el("span", "bl", s.blurb));
    b.addEventListener("click", function () {
      state.subject = key; state.mine = null; state.view = "lesson"; render();
    });
    return b;
  }
  function mineBox(p) {
    var b = el("button", "box mine");
    b.type = "button";
    b.appendChild(el("span", "ico", "\u270E"));
    b.appendChild(el("span", "nm", p.title));
    b.appendChild(el("span", "madetag", "Made by me"));
    b.addEventListener("click", function () {
      state.mine = p.id; state.subject = null; state.view = "mine"; render();
    });
    return b;
  }
  function makeBox() {
    var b = el("button", "box make");
    b.type = "button";
    b.appendChild(el("span", "ico", "\uFF0B"));
    b.appendChild(el("span", "nm", "Make"));
    b.appendChild(el("span", "bl", "Write a page and teach somebody"));
    b.addEventListener("click", function () {
      state.draft = { id: "", title: "", cat: state.cat === "mine" ? "science" : state.cat,
                      big: "", facts: [""], weird: [""], source: "", img: "" };
      state.view = "make"; render();
    });
    return b;
  }

  /* ----------------------------------------------------------- lesson -- */

  function backButton(label, fn) {
    var b = el("button", "btn ghost", label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }

  function renderLesson(key) {
    var s = DATA.subjects[key];
    if (!s) { state.view = "grid"; render(); return; }
    var page = el("section", "lesson");

    page.appendChild(backButton("\u2190 All subjects", function () {
      state.view = "grid"; state.subject = null; render();
    }));

    page.appendChild(el("h2", "ltitle", s.icon + "  " + s.title));

    var big = el("div", "big", s.big);
    if (s.bigWhy) big.appendChild(el("span", "why", s.bigWhy));
    page.appendChild(big);

    /* the thing you can poke */
    var w = buildWidget(s);
    if (w) {
      page.appendChild(el("h3", "sec", "Have a look"));
      page.appendChild(w);
    }

    page.appendChild(el("h3", "sec", "Facts"));
    page.appendChild(factCards(s.facts, s.sources, false));

    if (s.weird && s.weird.length) {
      page.appendChild(el("h3", "sec", "Weird but true"));
      page.appendChild(factCards(s.weird, s.sources, true));
    }

    if (s.words && s.words.length) {
      page.appendChild(el("h3", "sec", "Words to know"));
      var ul = el("ul", "words");
      s.words.forEach(function (x) {
        var li = el("li");
        li.appendChild(el("b", "", x.w));
        li.appendChild(document.createTextNode(" \u2014 " + x.d));
        ul.appendChild(li);
      });
      page.appendChild(ul);
    }

    if (s.quiz && s.quiz.length) {
      page.appendChild(el("h3", "sec", "Did it stick?"));
      var note = el("p", "", "No marks, no score. Tap one and find out.");
      note.style.color = "var(--muted)";
      note.style.marginTop = "-4px";
      page.appendChild(note);
      page.appendChild(buildQuiz(s.quiz));
    }

    if (s.games && s.games.length) {
      page.appendChild(el("h3", "sec", "Go and play with it"));
      var go = el("div", "go");
      s.games.forEach(function (g) {
        var a = el("a", "", g.n);
        a.href = g.u;
        if (/^https?:/.test(g.u)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        a.appendChild(el("span", "", g.why));
        go.appendChild(a);
      });
      page.appendChild(go);
    }

    if (s.sources && s.sources.length) {
      page.appendChild(el("h3", "sec", "Where this came from"));
      var box = el("div", "sources");
      box.appendChild(el("p", "", "Every fact above was looked up. These are the places it was looked up in."));
      var ol = el("ol");
      s.sources.forEach(function (src) {
        var li = el("li");
        var a = el("a", "", src.n);
        a.href = src.u; a.target = "_blank"; a.rel = "noopener noreferrer";
        li.appendChild(a);
        ol.appendChild(li);
      });
      box.appendChild(ol);
      page.appendChild(box);
    }

    main.appendChild(page);
  }

  function factCards(list, sources, odd) {
    var wrap = el("div", "cards");
    (list || []).forEach(function (f) {
      var c = el("div", "fact" + (odd ? " odd" : ""));
      c.appendChild(document.createTextNode(f.t));
      var src = sources && sources[f.s];
      if (src) {
        var s = el("span", "src");
        s.appendChild(document.createTextNode("Source: "));
        var a = el("a", "", src.n);
        a.href = src.u; a.target = "_blank"; a.rel = "noopener noreferrer";
        s.appendChild(a);
        c.appendChild(s);
      }
      wrap.appendChild(c);
    });
    return wrap;
  }

  /* A quiz with nothing to lose: the right answer lights up, the others go
     quiet, and the explanation appears. It never says "wrong". */
  function buildQuiz(qs) {
    var wrap = el("div", "quiz");
    qs.forEach(function (q) {
      var box = el("div", "q");
      box.appendChild(el("p", "qt", q.q));
      var opts = el("div", "opts");
      var why = el("p", "qwhy", q.why);
      why.hidden = true;
      var done = false;
      q.a.forEach(function (text, i) {
        var b = el("button", "opt", text);
        b.type = "button";
        b.addEventListener("click", function () {
          if (done) return;
          done = true;
          Array.prototype.forEach.call(opts.children, function (other, j) {
            other.className = "opt " + (j === q.c ? "yes" : "not");
          });
          why.hidden = false;
        });
        opts.appendChild(b);
      });
      box.appendChild(opts);
      box.appendChild(why);
      wrap.appendChild(box);
    });
    return wrap;
  }

  /* ---------------------------------------------------------- widgets -- */

  function widgetShell(hint) {
    var w = el("div", "widget");
    w.appendChild(el("p", "hint", hint));
    return w;
  }
  function readoutFor(w, placeholder) {
    var r = el("div", "readout");
    r.setAttribute("role", "status");
    r.appendChild(el("p", "pick", placeholder));
    w.appendChild(r);
    return r;
  }
  function say(readout, title, lines) {
    clear(readout);
    readout.appendChild(el("h4", "", title));
    lines.forEach(function (l) { if (l) readout.appendChild(el("p", "", l)); });
  }
  function onlyOnePressed(group, pressed) {
    Array.prototype.forEach.call(group.children, function (c) {
      if (c.setAttribute) c.setAttribute("aria-pressed", c === pressed ? "true" : "false");
    });
  }

  function buildWidget(s) {
    if (s.widget === "solar")    return solarWidget(s);
    if (s.widget === "tree")     return treeWidget(s);
    if (s.widget === "table")    return tableWidget(s);
    if (s.widget === "map")      return mapWidget(s);
    if (s.widget === "timeline") return timelineWidget(s);
    return null;
  }

  function solarWidget(s) {
    var w = widgetShell("Tap a planet. Sizes are roughly to scale with each other \u2014 but the real gaps between them are far, far bigger than this.");
    var row = el("div", "wrow");
    var out;
    (s.planets || []).forEach(function (p) {
      var b = el("button", "pbtn");
      b.type = "button";
      b.setAttribute("aria-label", p.n);
      var dot = el("span", "dot");
      dot.style.width = p.r * 2 + "px";
      dot.style.height = p.r * 2 + "px";
      dot.style.background = p.c;
      b.appendChild(dot);
      b.appendChild(el("span", "lbl", p.n));
      b.addEventListener("click", function () {
        onlyOnePressed(row, b);
        say(out, p.n, [p.d, p.f]);
      });
      row.appendChild(b);
    });
    w.appendChild(row);
    out = readoutFor(w, "Nothing picked yet.");
    return w;
  }

  function treeWidget(s) {
    var w = widgetShell("Every living thing belongs in one of these. Tap one.");
    var row = el("div", "chips");
    var out;
    (s.branches || []).forEach(function (b) {
      var c = el("button", "chip", b.n);
      c.type = "button";
      c.style.borderLeft = "8px solid " + b.c;
      c.addEventListener("click", function () {
        onlyOnePressed(row, c);
        say(out, b.n, [b.d, b.f]);
      });
      row.appendChild(c);
    });
    w.appendChild(row);
    out = readoutFor(w, "Nothing picked yet.");
    return w;
  }

  function tableWidget(s) {
    var w = widgetShell("There are 118 elements. Here are some worth knowing \u2014 tap one.");
    var grid = el("div", "ptable");
    var out;
    (s.elements || []).forEach(function (e) {
      var b = el("button", "el");
      b.type = "button";
      b.setAttribute("aria-label", e.n);
      b.appendChild(el("span", "z", e.z));
      b.appendChild(el("span", "sym", e.s));
      b.addEventListener("click", function () {
        onlyOnePressed(grid, b);
        say(out, e.n + " (" + e.s + ", number " + e.z + ")", [e.f]);
      });
      grid.appendChild(b);
    });
    w.appendChild(grid);
    out = readoutFor(w, "Nothing picked yet.");
    return w;
  }

  /* Rough continent outlines in real longitude and latitude, projected here
     rather than drawn by eye. Simplified a long way down — it is a sketch of
     the world, not a survey of it — but the shapes are in the right places. */
  var OUTLINES = {
    "North America": [[-168,65],[-156,71],[-130,70],[-110,73],[-90,74],[-75,73],[-60,66],[-55,52],[-66,45],[-70,41],[-76,35],[-81,25],[-87,21],[-95,18],[-105,22],[-114,30],[-122,37],[-125,48],[-135,57],[-150,59],[-165,62]],
    "South America": [[-81,8],[-70,11],[-60,10],[-50,3],[-35,-5],[-38,-13],[-48,-25],[-58,-34],[-62,-40],[-69,-52],[-75,-50],[-73,-40],[-71,-30],[-70,-18],[-78,-5],[-80,2]],
    "Africa": [[-17,15],[-5,25],[10,33],[20,32],[32,31],[35,22],[43,12],[51,12],[42,-2],[40,-15],[35,-24],[26,-34],[18,-34],[12,-18],[9,-1],[-8,5],[-14,11]],
    "Europe": [[-9,37],[-9,43],[-2,48],[2,51],[5,58],[12,55],[22,56],[28,60],[27,69],[40,67],[52,64],[57,55],[48,47],[38,44],[28,42],[18,40],[8,38],[-2,36]],
    "Asia": [[62,25],[70,20],[78,8],[85,20],[92,22],[98,8],[105,10],[112,20],[122,30],[135,35],[142,45],[152,60],[163,67],[176,67],[160,72],[130,73],[100,77],[78,73],[66,70],[62,55],[58,42],[60,33]],
    "Oceania": [[113,-22],[122,-18],[130,-12],[137,-12],[142,-10],[145,-15],[150,-22],[153,-28],[150,-37],[143,-39],[135,-35],[129,-32],[118,-34],[114,-28]],
    "Antarctica": [[-180,-72],[-150,-76],[-100,-74],[-60,-64],[-20,-71],[20,-70],[60,-67],[100,-66],[140,-66],[180,-78],[180,-86],[-180,-86]]
  };
  var MAP_W = 760, MAP_H = 400;
  function project(lon, lat) {
    return [ (lon + 180) / 360 * MAP_W, (90 - lat) / 180 * MAP_H ];
  }

  function mapWidget(s) {
    var w = widgetShell("Tap a continent. The shapes are simplified, and flat maps always stretch the top and bottom \u2014 Africa really is much bigger than it looks here.");
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + MAP_W + " " + MAP_H);
    svg.setAttribute("class", "map");
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "A simplified map of the world");

    var sea = document.createElementNS(NS, "rect");
    sea.setAttribute("class", "sea");
    sea.setAttribute("width", MAP_W); sea.setAttribute("height", MAP_H);
    sea.setAttribute("rx", "10");
    svg.appendChild(sea);

    var out;
    var shapes = [];
    (s.continents || []).forEach(function (c) {
      var pts = OUTLINES[c.n];
      if (!pts) return;
      var poly = document.createElementNS(NS, "polygon");
      poly.setAttribute("class", "land");
      poly.setAttribute("points", pts.map(function (p) {
        var xy = project(p[0], p[1]);
        return xy[0].toFixed(1) + "," + xy[1].toFixed(1);
      }).join(" "));
      poly.setAttribute("tabindex", "0");
      poly.setAttribute("role", "button");
      poly.setAttribute("aria-label", c.n);
      poly.setAttribute("aria-pressed", "false");
      var pick = function () {
        shapes.forEach(function (o) { o.setAttribute("aria-pressed", o === poly ? "true" : "false"); });
        say(out, c.n, [
          c.f,
          "People: " + c.pop + ".  Countries: " + (c.cn || "none") + ".",
          c.cn ? ("Biggest: " + c.big + ".  Smallest: " + c.small + ".") : ""
        ]);
      };
      poly.addEventListener("click", pick);
      poly.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
      });
      shapes.push(poly);
      svg.appendChild(poly);
    });
    w.appendChild(svg);
    out = readoutFor(w, "Nothing picked yet.");
    return w;
  }

  function timelineWidget(s) {
    var w = widgetShell("186 million years, in three parts. Tap one.");
    var tl = el("div", "tl");
    var out;
    (s.periods || []).forEach(function (p) {
      var b = el("button", "tlbar");
      b.type = "button";
      var sw = el("span", "swatch");
      sw.style.background = p.c;
      b.appendChild(sw);
      var mid = el("span");
      mid.appendChild(el("b", "", p.n));
      b.appendChild(mid);
      b.appendChild(el("span", "when", p.from + "\u2013" + p.to + " mya"));
      b.addEventListener("click", function () {
        onlyOnePressed(tl, b);
        say(out, p.n + "  (" + p.from + " to " + p.to + " million years ago)",
            [p.d, "Star of the show: " + p.star]);
      });
      tl.appendChild(b);
    });
    w.appendChild(tl);
    out = readoutFor(w, "Nothing picked yet. \u201Cmya\u201D means million years ago.");
    return w;
  }

  /* ------------------------------------------------------- his pages -- */

  function renderMine(id) {
    var p = readPages().filter(function (x) { return x.id === id; })[0];
    if (!p) { state.view = "grid"; render(); return; }
    var page = el("section", "lesson");

    page.appendChild(backButton("\u2190 All subjects", function () {
      state.view = "grid"; state.mine = null; render();
    }));

    page.appendChild(el("h2", "ltitle", "\u270E  " + p.title));
    var tagline = el("p", "byline", "A lesson written on this device.");
    page.appendChild(tagline);

    if (p.big) page.appendChild(el("div", "big", p.big));

    if (p.img) {
      var fig = el("div", "widget");
      var img = document.createElement("img");
      img.src = p.img;
      img.alt = "A picture chosen for " + p.title;
      img.style.maxWidth = "100%";
      img.style.borderRadius = "12px";
      img.style.display = "block";
      fig.appendChild(img);
      page.appendChild(fig);
    }

    var facts = p.facts.filter(Boolean);
    if (facts.length) {
      page.appendChild(el("h3", "sec", "Facts"));
      var wrap = el("div", "cards");
      facts.forEach(function (f) { wrap.appendChild(el("div", "fact", f)); });
      page.appendChild(wrap);
    }

    var weird = p.weird.filter(Boolean);
    if (weird.length) {
      page.appendChild(el("h3", "sec", "Weird but true"));
      var ww = el("div", "cards");
      weird.forEach(function (f) { ww.appendChild(el("div", "fact odd", f)); });
      page.appendChild(ww);
    }

    page.appendChild(el("h3", "sec", "Where this came from"));
    page.appendChild(el("p", "sources", p.source
      ? p.source
      : "No source was written down for this one."));

    var row = el("div", "row");
    row.style.marginTop = "22px";
    var edit = el("button", "btn", "Edit this page");
    edit.type = "button";
    edit.addEventListener("click", function () {
      state.draft = {
        id: p.id, title: p.title, cat: p.cat, big: p.big,
        facts: p.facts.length ? p.facts.slice() : [""],
        weird: p.weird.length ? p.weird.slice() : [""],
        source: p.source, img: p.img
      };
      state.view = "make"; render();
    });
    var save = el("button", "btn ghost", "Save a copy to Files");
    save.type = "button";
    save.addEventListener("click", function () { exportPage(p); });
    var del = el("button", "btn warn", "Delete");
    del.type = "button";
    del.addEventListener("click", function () {
      if (!window.confirm("Delete \u201C" + p.title + "\u201D? This cannot be undone.")) return;
      writePages(readPages().filter(function (x) { return x.id !== p.id; }));
      toast("Deleted.");
      state.view = "grid"; state.mine = null; render();
    });
    row.appendChild(edit); row.appendChild(save); row.appendChild(del);
    page.appendChild(row);

    main.appendChild(page);
  }

  function exportPage(p) {
    var lines = ["# " + p.title, ""];
    if (p.big) lines.push(p.big, "");
    if (p.facts.filter(Boolean).length) {
      lines.push("## Facts", "");
      p.facts.filter(Boolean).forEach(function (f) { lines.push("- " + f); });
      lines.push("");
    }
    if (p.weird.filter(Boolean).length) {
      lines.push("## Weird but true", "");
      p.weird.filter(Boolean).forEach(function (f) { lines.push("- " + f); });
      lines.push("");
    }
    lines.push("## Where this came from", "", p.source || "Not written down.");
    try {
      var blob = new Blob([lines.join("\n")], { type: "text/plain" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = p.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".txt";
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      toast("Saved.");
    } catch (e) { toast("That could not be saved."); }
  }

  /* ------------------------------------------------------ making one -- */

  function renderMake() {
    var d = state.draft;
    var page = el("section", "lesson");

    page.appendChild(backButton("\u2190 Back", function () {
      state.view = d.id ? "mine" : "grid";
      state.mine = d.id || null;
      render();
    }));

    page.appendChild(el("h2", "ltitle", d.id ? "Edit your page" : "Write a page"));
    page.appendChild(el("p", "tagline",
      "Pick something you know about. You do not have to fill in every box \u2014 a title and one fact is a page."));

    var form = el("div", "form");

    form.appendChild(textField("What is it called?", "e.g. Volcanoes", d.title, 80, function (v) { d.title = v; }));

    var catWrap = el("div", "field");
    var cl = el("label", "", "Which shelf does it go on?");
    cl.htmlFor = "ll-cat";
    var sel = el("select");
    sel.id = "ll-cat";
    DATA.categories.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.id; o.textContent = c.name;
      if (c.id === d.cat) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", function () { d.cat = sel.value; });
    catWrap.appendChild(cl); catWrap.appendChild(sel);
    form.appendChild(catWrap);

    form.appendChild(areaField("The big thing", "The one sentence you most want somebody to remember.", d.big, 300, function (v) { d.big = v; }));

    form.appendChild(listField("Facts", "One idea per box. Add as many as you like.", d.facts, function (list) { d.facts = list; }));
    form.appendChild(listField("Weird but true", "The odd ones. Optional, but they are the best bit.", d.weird, function (list) { d.weird = list; }));

    form.appendChild(areaField("Where did you find this out?",
      "A book, a website, a person, a programme. Saying where you learned something is what makes it trustworthy.",
      d.source, 300, function (v) { d.source = v; }));

    /* a picture, shrunk before it is stored so it cannot fill the device */
    var pic = el("div", "field");
    var pl = el("label", "", "A picture (optional)");
    pl.htmlFor = "ll-img";
    var fi = document.createElement("input");
    fi.type = "file"; fi.accept = "image/*"; fi.id = "ll-img";
    var prev = el("div");
    function showPrev() {
      clear(prev);
      if (!d.img) return;
      var i = document.createElement("img");
      i.src = d.img; i.alt = "The picture you chose";
      i.style.maxWidth = "220px"; i.style.borderRadius = "10px"; i.style.marginTop = "8px";
      i.style.display = "block";
      var rm = el("button", "btn ghost", "Remove picture");
      rm.type = "button";
      rm.style.marginTop = "8px";
      rm.addEventListener("click", function () { d.img = ""; showPrev(); });
      prev.appendChild(i); prev.appendChild(rm);
    }
    fi.addEventListener("change", function () {
      var f = fi.files && fi.files[0];
      if (!f) return;
      shrink(f, function (dataUrl) {
        if (!dataUrl) { toast("That picture could not be read."); return; }
        d.img = dataUrl; showPrev();
      });
    });
    pic.appendChild(pl);
    pic.appendChild(el("span", "help", "Stays on this device. It is made smaller before it is saved."));
    pic.appendChild(fi);
    pic.appendChild(prev);
    form.appendChild(pic);
    showPrev();

    var row = el("div", "row");
    var save = el("button", "btn", d.id ? "Save changes" : "Publish it");
    save.type = "button";
    save.addEventListener("click", function () {
      if (!d.title.trim()) { toast("It needs a name first."); return; }
      var list = readPages();
      var rec = {
        id: d.id || ("p" + Date.now() + Math.floor(Math.random() * 1000)),
        title: d.title.trim(), cat: d.cat, big: d.big.trim(),
        facts: d.facts.map(function (f) { return f.trim(); }).filter(Boolean),
        weird: d.weird.map(function (f) { return f.trim(); }).filter(Boolean),
        source: d.source.trim(), img: d.img, made: Date.now()
      };
      var i = -1;
      list.forEach(function (x, n) { if (x.id === rec.id) i = n; });
      if (i >= 0) list[i] = rec; else list.push(rec);
      if (!writePages(list)) return;
      toast(d.id ? "Saved." : "Published. It is on the shelf now.");
      state.view = "mine"; state.mine = rec.id; state.cat = rec.cat; render();
    });
    row.appendChild(save);
    form.appendChild(row);

    page.appendChild(form);
    main.appendChild(page);
  }

  function textField(label, help, value, max, onChange) {
    var f = el("div", "field");
    var id = "f" + Math.random().toString(36).slice(2, 8);
    var l = el("label", "", label); l.htmlFor = id;
    var i = document.createElement("input");
    i.type = "text"; i.id = id; i.maxLength = max; i.value = value || "";
    i.addEventListener("input", function () { onChange(i.value); });
    f.appendChild(l);
    if (help) f.appendChild(el("span", "help", help));
    f.appendChild(i);
    return f;
  }
  function areaField(label, help, value, max, onChange) {
    var f = el("div", "field");
    var id = "f" + Math.random().toString(36).slice(2, 8);
    var l = el("label", "", label); l.htmlFor = id;
    var t = document.createElement("textarea");
    t.id = id; t.maxLength = max; t.value = value || "";
    t.addEventListener("input", function () { onChange(t.value); });
    f.appendChild(l);
    if (help) f.appendChild(el("span", "help", help));
    f.appendChild(t);
    return f;
  }
  function listField(label, help, values, onChange) {
    var f = el("div", "field");
    f.appendChild(el("label", "", label));
    f.appendChild(el("span", "help", help));
    var list = values && values.length ? values.slice() : [""];
    var holder = el("div", "rowlist");
    function draw() {
      clear(holder);
      list.forEach(function (v, i) {
        var ri = el("div", "ri");
        var t = document.createElement("textarea");
        t.value = v; t.maxLength = 600;
        t.setAttribute("aria-label", label + " " + (i + 1));
        t.addEventListener("input", function () { list[i] = t.value; onChange(list); });
        ri.appendChild(t);
        if (list.length > 1) {
          var x = el("button", "del", "\u00D7");
          x.type = "button";
          x.setAttribute("aria-label", "Remove " + label.toLowerCase() + " " + (i + 1));
          x.addEventListener("click", function () {
            list.splice(i, 1); onChange(list); draw();
          });
          ri.appendChild(x);
        }
        holder.appendChild(ri);
      });
      var add = el("button", "btn ghost", "\uFF0B Add another");
      add.type = "button";
      add.addEventListener("click", function () { list.push(""); onChange(list); draw(); });
      holder.appendChild(add);
    }
    draw();
    onChange(list);
    f.appendChild(holder);
    return f;
  }

  /* Shrink a chosen picture so a few of them cannot fill up the device. */
  function shrink(file, done) {
    var reader = new FileReader();
    reader.onerror = function () { done(null); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { done(null); };
      img.onload = function () {
        var max = 900;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        try {
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          done(c.toDataURL("image/jpeg", 0.75));
        } catch (e) { done(null); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ------------------------------------------------------------ paint -- */

  function render() {
    renderCats();
    clear(main);
    if (state.view === "lesson" && state.subject) renderLesson(state.subject);
    else if (state.view === "mine" && state.mine) renderMine(state.mine);
    else if (state.view === "make" && state.draft) renderMake();
    else renderGrid();
    window.scrollTo(0, 0);
  }

  render();

  /* He spelled it "Little Lernig" on the page this was designed from.
     Type that into the console and it says hello back. */
  window.littlelernig = function () {
    toast("That is how it was spelled on the drawing. \u2728");
    return "Little Lernig \u2014 the original and best.";
  };
})();
