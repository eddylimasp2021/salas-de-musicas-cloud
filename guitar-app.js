(function (t) {
  function e(e) {
    for (var i, r, a = e[0], c = e[1], l = e[2], u = 0, d = []; u < a.length; u++)
      ((r = a[u]),
        Object.prototype.hasOwnProperty.call(n, r) && n[r] && d.push(n[r][0]),
        (n[r] = 0));
    for (i in c) Object.prototype.hasOwnProperty.call(c, i) && (t[i] = c[i]);
    h && h(e);
    while (d.length) d.shift()();
    return (o.push.apply(o, l || []), s());
  }
  function s() {
    for (var t, e = 0; e < o.length; e++) {
      for (var s = o[e], i = !0, a = 1; a < s.length; a++) {
        var c = s[a];
        0 !== n[c] && (i = !1);
      }
      i && (o.splice(e--, 1), (t = r((r.s = s[0]))));
    }
    return t;
  }
  var i = {},
    n = { app: 0 },
    o = [];
  function r(e) {
    if (i[e]) return i[e].exports;
    var s = (i[e] = { i: e, l: !1, exports: {} });
    return (t[e].call(s.exports, s, s.exports, r), (s.l = !0), s.exports);
  }
  ((r.m = t),
    (r.c = i),
    (r.d = function (t, e, s) {
      r.o(t, e) || Object.defineProperty(t, e, { enumerable: !0, get: s });
    }),
    (r.r = function (t) {
      ("undefined" !== typeof Symbol &&
        Symbol.toStringTag &&
        Object.defineProperty(t, Symbol.toStringTag, { value: "Module" }),
        Object.defineProperty(t, "__esModule", { value: !0 }));
    }),
    (r.t = function (t, e) {
      if ((1 & e && (t = r(t)), 8 & e)) return t;
      if (4 & e && "object" === typeof t && t && t.__esModule) return t;
      var s = Object.create(null);
      if (
        (r.r(s),
        Object.defineProperty(s, "default", { enumerable: !0, value: t }),
        2 & e && "string" != typeof t)
      )
        for (var i in t)
          r.d(
            s,
            i,
            function (e) {
              return t[e];
            }.bind(null, i),
          );
      return s;
    }),
    (r.n = function (t) {
      var e =
        t && t.__esModule
          ? function () {
              return t["default"];
            }
          : function () {
              return t;
            };
      return (r.d(e, "a", e), e);
    }),
    (r.o = function (t, e) {
      return Object.prototype.hasOwnProperty.call(t, e);
    }),
    (r.p = ""));
  var a = (window["webpackJsonp"] = window["webpackJsonp"] || []),
    c = a.push.bind(a);
  ((a.push = e), (a = a.slice()));
  for (var l = 0; l < a.length; l++) e(a[l]);
  var h = c;
  (o.push([0, "chunk-vendors"]), s());
})({
  0: function (t, e, s) {
    t.exports = s("56d7");
  },
  "12b9": function (t, e, s) {},
  "15f1": function (t, e, s) {},
  1795: function (t, e, s) {
    "use strict";
    s("12b9");
  },
  "56d7": function (t, e, s) {
    "use strict";
    (s.r(e),
      s.d(e, "serverBus", function () {
        return it;
      }));
    (s("cadf"), s("551c"), s("f751"), s("097d"));
    var i = s("2b0e"),
      n = function () {
        var t = this,
          e = t._self._c;
        return e(
          "div",
          { staticClass: "classic-guitar" },
          [e("div", { staticClass: "buttons-wrap" }, [e("Buttons")], 1), e("Neck")],
          1,
        );
      },
      o = [],
      r = function () {
        var t = this,
          e = t._self._c;
        return e("div", { staticClass: "buttons-module" }, [
          e(
            "div",
            { staticClass: "buttons-module-inner" },
            [
              e(
                "button",
                {
                  class: { active: t.isActiveButtons.isActiveMark },
                  on: {
                    click: function (e) {
                      return t.mark();
                    },
                  },
                },
                [t._v("\n      " + t._s(t.buttonMarkName) + "\n    ")],
              ),
              e("Controls"),
              e(
                "button",
                {
                  attrs: { disabled: t.isActiveButtons.isActivePlayAll },
                  on: {
                    click: function (e) {
                      return t.playAllStrings();
                    },
                  },
                },
                [t._v("\n      " + t._s(t.buttonPlayName) + "\n    ")],
              ),
              e(
                "button",
                {
                  staticClass: "button-tuner",
                  class: { active: t.isActiveButtons.isActiveTuner },
                  on: {
                    click: function (e) {
                      return t.tuner();
                    },
                  },
                },
                [t._v("\n      " + t._s(t.buttonTunerName) + "\n    ")],
              ),
              e(
                "div",
                {
                  ref: "dropdownMenu",
                  staticClass: "dropdown",
                  on: {
                    mouseover: function (e) {
                      t.toggleMenu = !0;
                    },
                    mouseleave: function (e) {
                      t.toggleMenu = !1;
                    },
                  },
                },
                [
                  e(
                    "button",
                    {
                      on: {
                        touchstart: function (e) {
                          t.toggleMenu = !t.toggleMenu;
                        },
                      },
                    },
                    [t._v("\n        " + t._s(t.soundsButton) + "\n      ")],
                  ),
                  e(
                    "div",
                    {
                      directives: [
                        {
                          name: "show",
                          rawName: "v-show",
                          value: t.toggleMenu,
                          expression: "toggleMenu",
                        },
                      ],
                      staticClass: "dropdown-content",
                    },
                    [
                      e("ul", [
                        e(
                          "li",
                          {
                            on: {
                              click: function (e) {
                                return t.soundSwitch("steel", t.countryGuitarButton);
                              },
                            },
                          },
                          [t._v("\n            " + t._s(t.countryGuitarButton) + "\n          ")],
                        ),
                        e(
                          "li",
                          {
                            on: {
                              click: function (e) {
                                return t.soundSwitch("classical", t.acousticGuitarButton);
                              },
                            },
                          },
                          [t._v("\n            " + t._s(t.acousticGuitarButton) + "\n          ")],
                        ),
                        e(
                          "li",
                          {
                            on: {
                              click: function (e) {
                                return t.soundSwitch("electric", t.electricGuitarButton);
                              },
                            },
                          },
                          [t._v("\n            " + t._s(t.electricGuitarButton) + "\n          ")],
                        ),
                      ]),
                    ],
                  ),
                ],
              ),
              t.isActiveButtons.isActiveReset
                ? e(
                    "button",
                    {
                      on: {
                        click: function (e) {
                          return t.resetNotes();
                        },
                      },
                    },
                    [t._v("\n      " + t._s(t.resetButton) + "\n    ")],
                  )
                : t._e(),
            ],
            1,
          ),
        ]);
      },
      a = [],
      c = function () {
        var t = this,
          e = t._self._c;
        return e("div", { staticClass: "controls-dropdown" }, [
          e(
            "div",
            {
              ref: "dropdownMenu",
              staticClass: "dropdown",
              on: {
                mouseover: function (e) {
                  t.toggleMenu = !0;
                },
                mouseleave: function (e) {
                  t.toggleMenu = !1;
                },
              },
            },
            [
              e(
                "button",
                {
                  on: {
                    touchstart: function (e) {
                      t.toggleMenu = !t.toggleMenu;
                    },
                  },
                },
                [t._v("\n      " + t._s(t.buttonName) + "\n    ")],
              ),
              e(
                "ul",
                {
                  directives: [
                    {
                      name: "show",
                      rawName: "v-show",
                      value: t.toggleMenu,
                      expression: "toggleMenu",
                    },
                  ],
                  staticClass: "dropdown--highlight",
                },
                [
                  e("li", {
                    class: { active: "c" == t.selected },
                    attrs: { "data-note-color": "sort-c" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.c)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.c, "c");
                      },
                    },
                  }),
                  e("div", { staticClass: "group--notes" }, [
                    e("li", {
                      class: { active: "cis" == t.selected },
                      attrs: { "data-note-color": "sort-c" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.cis)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.cis, "cis");
                        },
                      },
                    }),
                    e("li", {
                      class: { active: "des" == t.selected },
                      attrs: { "data-note-color": "sort-d" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.des)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.des, "des");
                        },
                      },
                    }),
                  ]),
                  e("li", {
                    class: { active: "d" == t.selected },
                    attrs: { "data-note-color": "sort-d" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.d)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.d, "d");
                      },
                    },
                  }),
                  e("div", { staticClass: "group--notes" }, [
                    e("li", {
                      class: { active: "dis" == t.selected },
                      attrs: { "data-note-color": "sort-d" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.dis)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.dis, "dis");
                        },
                      },
                    }),
                    e("li", {
                      class: { active: "es" == t.selected },
                      attrs: { "data-note-color": "sort-e" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.es)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.es, "es");
                        },
                      },
                    }),
                  ]),
                  e("li", {
                    class: { active: "e" == t.selected },
                    attrs: { "data-note-color": "sort-e" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.e)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.e, "e");
                      },
                    },
                  }),
                  e("li", {
                    class: { active: "f" == t.selected },
                    attrs: { "data-note-color": "sort-f" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.f)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.f, "f");
                      },
                    },
                  }),
                  e("div", { staticClass: "group--notes" }, [
                    e("li", {
                      class: { active: "fis" == t.selected },
                      attrs: { "data-note-color": "sort-f" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.fis)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.fis, "fis");
                        },
                      },
                    }),
                    e("li", {
                      class: { active: "ges" == t.selected },
                      attrs: { "data-note-color": "sort-g" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.ges)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.ges, "ges");
                        },
                      },
                    }),
                  ]),
                  e("li", {
                    class: { active: "g" == t.selected },
                    attrs: { "data-note-color": "sort-g" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.g)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.g, "g");
                      },
                    },
                  }),
                  e("div", { staticClass: "group--notes" }, [
                    e("li", {
                      class: { active: "gis" == t.selected },
                      attrs: { "data-note-color": "sort-g" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.gis)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.gis, "gis");
                        },
                      },
                    }),
                    e("li", {
                      class: { active: "as" == t.selected },
                      attrs: { "data-note-color": "sort-a" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.as)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.as, "as");
                        },
                      },
                    }),
                  ]),
                  e("li", {
                    class: { active: "a" == t.selected },
                    attrs: { "data-note-color": "sort-a" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.a)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.a, "a");
                      },
                    },
                  }),
                  e("div", { staticClass: "group--notes" }, [
                    e("li", {
                      class: { active: "ais" == t.selected },
                      attrs: { "data-note-color": "sort-a" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.ais)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.ais, "ais");
                        },
                      },
                    }),
                    e("li", {
                      class: { active: "b" == t.selected },
                      attrs: { "data-note-color": "sort-h" },
                      domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.b)) },
                      on: {
                        click: function (e) {
                          return t.showNotes(t.selectedNotes.b, "b");
                        },
                      },
                    }),
                  ]),
                  e("li", {
                    class: { active: "h" == t.selected },
                    attrs: { "data-note-color": "sort-h" },
                    domProps: { innerHTML: t._s(t.noteShowObjectValueHTML(t.h)) },
                    on: {
                      click: function (e) {
                        return t.showNotes(t.selectedNotes.h, "h");
                      },
                    },
                  }),
                ],
              ),
            ],
          ),
        ]);
      },
      l = [],
      h =
        (s("ac6a"),
        s("456d"),
        {
          name: "Controls",
          data: function () {
            var t = window.translation.classicGuitar,
              e = t.buttonsNames.highlightButton,
              s = t.noteData,
              i = s.c,
              n = s.cis,
              o = s.des,
              r = s.d,
              a = s.dis,
              c = s.es,
              l = s.e,
              h = s.f,
              u = s.fis,
              d = s.ges,
              f = s.g,
              g = s.gis,
              v = s.as,
              w = s.a,
              b = s.ais,
              p = s.b,
              m = s.h;
            return {
              selected: null,
              c: i,
              cis: n,
              des: o,
              d: r,
              dis: a,
              es: c,
              e: l,
              f: h,
              fis: u,
              ges: d,
              g: f,
              gis: g,
              as: v,
              a: w,
              ais: b,
              b: p,
              h: m,
              selectedNotes: {
                c: ["h2", "a4", "g6", "f9", "e9", "d11", "h14"],
                cis: ["h3", "a5", "g7", "f10", "e10", "d12"],
                des: ["h3", "a5", "g7", "f10", "e10", "d12"],
                d: ["d1", "h4", "a6", "g8", "f11", "e11", "d13"],
                dis: ["d2", "h5", "a7", "g9", "f12", "e12", "d14"],
                es: ["d2", "h5", "a7", "g9", "f12", "e12", "d14"],
                e: ["f1", "e1", "d3", "h6", "a8", "g10", "f13", "e13"],
                f: ["f2", "e2", "d4", "h7", "a9", "g11", "f14", "e14"],
                fis: ["f3", "e3", "d5", "h8", "a10", "g12"],
                ges: ["f3", "e3", "d5", "h8", "a10", "g12"],
                g: ["f4", "g1", "e4", "d6", "h9", "a11", "g13"],
                gis: ["g2", "f5", "e5", "d7", "h10", "a12", "g14"],
                as: ["g2", "f5", "e5", "d7", "h10", "a12", "g14"],
                a: ["a1", "g3", "f6", "e6", "d8", "h11", "a13"],
                ais: ["a2", "g4", "f7", "e7", "d9", "h12", "a14"],
                b: ["a2", "g4", "f7", "e7", "d9", "h12", "a14"],
                h: ["h1", "a3", "g5", "f8", "e8", "d10", "h13"],
              },
              buttonName: e,
              toggleMenu: !1,
              touchMove: !1,
            };
          },
          created: function () {
            (document.addEventListener("touchend", this.handleOutsideClick),
              document.addEventListener("touchmove", this.handleOutsideTouchMove));
          },
          destroyed: function () {
            (document.removeEventListener("touchend", this.handleOutsideClick),
              document.removeEventListener("touchmove", this.handleOutsideTouchMove));
          },
          methods: {
            showNotes: function (t, e) {
              (this.selected === e
                ? ((this.selected = !1), it.$emit("clearNotesFromControl"))
                : ((this.selected = e), it.$emit("showNotesFromControl", t, e)),
                (this.toggleMenu = !this.toggleMenu));
            },
            noteShowObjectKey: function (t) {
              return Object.keys(t)[0];
            },
            noteShowObjectValueHTML: function (t) {
              return t;
            },
            handleOutsideClick: function (t) {
              var e = this.$refs.dropdownMenu,
                s = t.target;
              (e === s || e.contains(s) || this.touchMove || (this.toggleMenu = !1),
                (this.touchMove = !1));
            },
            handleOutsideTouchMove: function (t) {
              this.touchMove = !0;
            },
          },
        }),
      u = h,
      d = (s("86e8"), s("2877")),
      f = Object(d["a"])(u, c, l, !1, null, "6cce78e6", null),
      g = f.exports,
      v = {
        name: "Buttons",
        components: { Controls: g },
        data: function () {
          var t = window.translation.classicGuitar.buttonsNames,
            e = t.markButton,
            s = t.resetButton,
            i = t.tunerButton,
            n = t.playButton,
            o = t.soundsDropDown,
            r = o.defaultButton,
            a = o.countryGuitarButton,
            c = o.acousticGuitarButton,
            l = o.electricGuitarButton;
          return {
            isActiveButtons: {
              isActiveMark: !1,
              isActiveReset: !1,
              isActiveTuner: !1,
              isActivePlayAll: !1,
            },
            buttonMarkName: e,
            buttonResetName: s,
            buttonTunerName: i,
            buttonPlayName: n,
            soundsButton: r,
            resetButton: s,
            countryGuitarButton: a,
            acousticGuitarButton: c,
            electricGuitarButton: l,
            toggleMenu: !1,
            touchMove: !1,
          };
        },
        updated: function () {
          it.$emit("buttonsHandle", this.isActiveButtons);
        },
        mounted: function () {
          it.$emit("buttonsHandle", this.isActiveButtons);
        },
        created: function () {
          var t = this;
          (it.$on("resetButtonToggle", function (e) {
            t.isActiveButtons.isActiveReset = e.isActiveReset;
          }),
            document.addEventListener("touchend", this.handleOutsideClick),
            document.addEventListener("touchmove", this.handleOutsideTouchMove));
        },
        destroyed: function () {
          document.removeEventListener("touchend", this.handleOutsideClick);
        },
        methods: {
          mark: function () {
            ((this.isActiveButtons.isActiveMark = !this.isActiveButtons.isActiveMark),
              (this.isActiveButtons.isActivePlayAll = !1),
              this.isActiveButtons.isActiveTuner && it.$emit("clearNotesArray"),
              (this.isActiveButtons.isActiveTuner = !1));
          },
          resetNotes: function () {
            ((this.isActiveButtons.isActiveReset = !1), it.$emit("clearNotesArray"));
          },
          tuner: function () {
            ((this.isActiveButtons.isActiveReset = !1),
              (this.isActiveButtons.isActiveMark = !1),
              (this.isActiveButtons.isActivePlayAll = !this.isActiveButtons.isActivePlayAll),
              (this.isActiveButtons.isActiveTuner = !this.isActiveButtons.isActiveTuner),
              it.$emit("clearNotesArray"));
          },
          playAllStrings: function () {
            it.$emit("playAllStrings");
          },
          soundSwitch: function (t, e) {
            ((this.soundsButton = e),
              it.$emit("soundSwitch", t),
              (this.toggleMenu = !this.toggleMenu));
          },
          handleOutsideClick: function (t) {
            var e = this.$refs.dropdownMenu,
              s = t.target;
            (e === s || e.contains(s) || this.touchMove || (this.toggleMenu = !1),
              (this.touchMove = !1));
          },
          handleOutsideTouchMove: function (t) {
            this.touchMove = !0;
          },
        },
      },
      w = v,
      b = (s("6b3c"), Object(d["a"])(w, r, a, !1, null, null, null)),
      p = b.exports,
      m = (s("d25f"), s("ade3")),
      y =
        (s("6762"),
        s("2fdb"),
        function () {
          var t = this,
            e = t._self._c;
          return e("div", { ref: "scrollableElement", staticClass: "guitar-neck" }, [
            e(
              "ul",
              [
                e("Headstock"),
                t._l(t.notesArr, function (s, i) {
                  return e(
                    "li",
                    { key: i, class: { "fret--first": 0 == i } },
                    [
                      3 == i || 5 == i || 7 == i || 9 == i
                        ? e("div", { staticClass: "dots" })
                        : t._e(),
                      12 == i
                        ? e("div", { staticClass: "dots-double" }, [e("span"), e("span")])
                        : t._e(),
                      t._l(s, function (s, n, o) {
                        return e(
                          "span",
                          {
                            key: o,
                            class: Object(m["a"])(
                              {
                                "active--note": t.isActiveNote.includes(n),
                                "show--note": t.activeNoteWhite.includes(n),
                              },
                              "note-".concat(n),
                              !0,
                            ),
                            attrs: { note: s },
                            on: {
                              click: [
                                function (e) {
                                  if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return null;
                                  t.clickHandle(
                                    n,
                                    t.activeNoteWhite.includes(n),
                                    s,
                                    t.notesCollection[i][n],
                                  );
                                },
                                function (e) {
                                  if (!e.altKey) return null;
                                  t.shiftHandle(n, t.activeNoteWhite.includes(n), s);
                                },
                              ],
                              touchstart: function (e) {
                                t.handleTouchStart(
                                  n,
                                  t.activeNoteWhite.includes(n),
                                  s,
                                  t.notesCollection[i][n],
                                );
                              },
                              touchend: function (e) {
                                return t.handleTouchEnd(n);
                              },
                            },
                          },
                          [
                            0 === i
                              ? e("span", {
                                  staticClass: "open-fret-note-name",
                                  domProps: { innerHTML: t._s(t.extractHTML(s)) },
                                })
                              : t._e(),
                            (t.activeNotesURL.filter(function (t) {
                              return t == n;
                            })[0],
                            e("i", { staticClass: "note-name" }, [
                              e("span", { domProps: { innerHTML: t._s(t.extractHTML(s)) } }),
                            ])),
                          ],
                        );
                      }),
                    ],
                    2,
                  );
                }),
                e("Strings"),
                e("SoundStorage"),
              ],
              2,
            ),
          ]);
        }),
      O = [],
      j =
        (s("1c01"),
        s("58b2"),
        s("8e6e"),
        s("14b9"),
        s("8615"),
        s("0cd8"),
        s("55dd"),
        s("57e7"),
        s("78ce"),
        s("ffc1"),
        s("6d67"),
        s("f3e2"),
        s("28a5"),
        function () {
          var t = this,
            e = t._self._c;
          return e("ul", { staticClass: "strings" }, [
            e("li", [
              e("span", {
                staticClass: "string-left",
                style: { flexGrow: t.strings.f.flexGrowLeft },
              }),
              e("span", {
                ref: "string_f",
                staticClass: "string-right",
                style: { flexGrow: t.strings.f.flexGrowRight },
              }),
            ]),
            e("li", [
              e("span", {
                staticClass: "string-left",
                style: { flexGrow: t.strings.h.flexGrowLeft },
              }),
              e("span", {
                ref: "string_h",
                staticClass: "string-right",
                style: { flexGrow: t.strings.h.flexGrowRight },
              }),
            ]),
            e("li", [
              e("span", {
                staticClass: "string-left",
                style: { flexGrow: t.strings.g.flexGrowLeft },
              }),
              e("span", {
                ref: "string_g",
                staticClass: "string-right",
                style: { flexGrow: t.strings.g.flexGrowRight },
              }),
            ]),
            e("li", [
              e("span", {
                staticClass: "string-left",
                style: { flexGrow: t.strings.d.flexGrowLeft },
              }),
              e("span", {
                ref: "string_d",
                staticClass: "string-right",
                style: { flexGrow: t.strings.d.flexGrowRight },
              }),
            ]),
            e("li", [
              e("span", {
                staticClass: "string-left",
                style: { flexGrow: t.strings.a.flexGrowLeft },
              }),
              e("span", {
                ref: "string_a",
                staticClass: "string-right",
                style: { flexGrow: t.strings.a.flexGrowRight },
              }),
            ]),
            e("li", [
              e("span", {
                staticClass: "string-left",
                style: { flexGrow: t.strings.e.flexGrowLeft },
              }),
              e("span", {
                ref: "string_e",
                staticClass: "string-right",
                style: { flexGrow: t.strings.e.flexGrowRight },
              }),
            ]),
          ]);
        }),
      k = [],
      N = s("cffa"),
      S = {
        name: "Strings",
        data: function () {
          return {
            strings: {
              f: { flexGrowLeft: 11.5, flexGrowRight: 0.5 },
              h: { flexGrowLeft: 11.5, flexGrowRight: 0.5 },
              g: { flexGrowLeft: 11.5, flexGrowRight: 0.5 },
              d: { flexGrowLeft: 11.5, flexGrowRight: 0.5 },
              a: { flexGrowLeft: 11.5, flexGrowRight: 0.5 },
              e: { flexGrowLeft: 11.5, flexGrowRight: 0.5 },
            },
          };
        },
        updated: function () {},
        created: function () {
          var t = this;
          it.$on("shakeString", function (e) {
            ((t.noteString = e), t.shakeStringFunc(e));
          });
        },
        methods: {
          shakeStringFunc: function (t) {
            var e,
              s = this.$refs.string_f,
              i = this.$refs.string_h,
              n = this.$refs.string_g,
              o = this.$refs.string_d,
              r = this.$refs.string_a,
              a = this.$refs.string_e,
              c = t.slice(0, 1),
              l = parseInt(t.slice(1) - 1 + 0.5);
            switch (((e = l > 5 ? 1.5 : 1), c)) {
              case "f":
                ((this.strings.f.flexGrowLeft = l),
                  (this.strings.f.flexGrowRight = 14 - l),
                  N["b"].fromTo(
                    s,
                    4,
                    { rotation: e },
                    { rotation: 0, ease: N["a"].easeOut.config(e, 0.02) },
                  ));
                break;
              case "h":
                ((this.strings.h.flexGrowLeft = l),
                  (this.strings.h.flexGrowRight = 14 - l),
                  N["b"].fromTo(
                    i,
                    4,
                    { rotation: e },
                    { rotation: 0, ease: N["a"].easeOut.config(e, 0.02) },
                  ));
                break;
              case "g":
                ((this.strings.g.flexGrowLeft = l),
                  (this.strings.g.flexGrowRight = 14 - l),
                  N["b"].fromTo(
                    n,
                    4,
                    { rotation: e },
                    { rotation: 0, ease: N["a"].easeOut.config(e, 0.02) },
                  ));
                break;
              case "d":
                ((this.strings.d.flexGrowLeft = l),
                  (this.strings.d.flexGrowRight = 14 - l),
                  N["b"].fromTo(
                    o,
                    4,
                    { rotation: e },
                    { rotation: 0, ease: N["a"].easeOut.config(e, 0.02) },
                  ));
                break;
              case "a":
                ((this.strings.a.flexGrowLeft = l),
                  (this.strings.a.flexGrowRight = 14 - l),
                  N["b"].fromTo(
                    r,
                    4,
                    { rotation: e },
                    { rotation: 0, ease: N["a"].easeOut.config(e, 0.02) },
                  ));
                break;
              case "e":
                ((this.strings.e.flexGrowLeft = l),
                  (this.strings.e.flexGrowRight = 14 - l),
                  N["b"].fromTo(
                    a,
                    4,
                    { rotation: e },
                    { rotation: 0, ease: N["a"].easeOut.config(e, 0.02) },
                  ));
                break;
            }
          },
        },
      },
      A = S,
      T = (s("8664"), Object(d["a"])(A, j, k, !1, null, "556f695a", null)),
      M = T.exports,
      L = function () {
        var t = this,
          e = t._self._c;
        return e("div");
      },
      P = [],
      C = s("1e5c"),
      H = window.translation.classicGuitar,
      x = H.noteData,
      _ = H.keys,
      E = {
        name: "SoundStorage",
        data: function () {
          var t = {
            c: { notes: ["h2", "a4", "g6", "f9", "e9", "d11", "h14"], toggle: !1, noteName: "c" },
            cis: { notes: ["h3", "a5", "g7", "f10", "e10", "d12"], toggle: !0, noteName: "des" },
            des: { notes: ["h3", "a5", "g7", "f10", "e10", "d12"], toggle: !0, noteName: "des" },
            d: { notes: ["d1", "h4", "a6", "g8", "f11", "e11", "d13"], toggle: !1, noteName: "d" },
            dis: {
              notes: ["d2", "h5", "a7", "g9", "f12", "e12", "d14"],
              toggle: !0,
              noteName: "es",
            },
            es: {
              notes: ["d2", "h5", "a7", "g9", "f12", "e12", "d14"],
              toggle: !0,
              noteName: "es",
            },
            e: {
              notes: ["f1", "e1", "d3", "h6", "a8", "g10", "f13", "e13"],
              toggle: !1,
              noteName: "e",
            },
            f: {
              notes: ["f2", "e2", "d4", "h7", "a9", "g11", "f14", "e14"],
              toggle: !1,
              noteName: "f",
            },
            fis: {
              notes: ["f3", "e3", "d5", "h8", "a10", "g12", "f14"],
              toggle: !0,
              noteName: "ges",
            },
            ges: {
              notes: ["f3", "e3", "d5", "h8", "a10", "g12", "f14"],
              toggle: !0,
              noteName: "ges",
            },
            g: { notes: ["g1", "e4", "d6", "h9", "a11", "g13"], toggle: !1, noteName: "g" },
            gis: {
              notes: ["g2", "f5", "e5", "d7", "h10", "a12", "g14"],
              toggle: !0,
              noteName: "as",
            },
            as: {
              notes: ["g2", "f5", "e5", "d7", "h10", "a12", "g14"],
              toggle: !0,
              noteName: "as",
            },
            a: { notes: ["a1", "g3", "f6", "e6", "d8", "h11", "a13"], toggle: !1, noteName: "a" },
            ais: { notes: ["a2", "g4", "f7", "e7", "d9", "h12", "a14"], toggle: !0, noteName: "b" },
            b: { notes: ["a2", "g4", "f7", "e7", "d9", "h12", "a14"], toggle: !0, noteName: "b" },
            h: { notes: ["h1", "a3", "g5", "f8", "e8", "d10", "h13"], toggle: !1, noteName: "h" },
          };
          Object.entries(t).map(function (t, e) {
            var s = t[1],
              i = Object.values(x[t[0]])[0];
            return (Object.assign(s, i), t[1]);
          });
          var e = [
            { f1: "e", h1: "h", g1: "g", d1: "d", a1: "a", e1: "e" },
            { f2: "f", h2: "c", g2: "gis", d2: "dis", a2: "ais", e2: "f" },
            { f3: "fis", h3: "cis", g3: "a", d3: "e", a3: "h", e3: "fis" },
            { f4: "g", h4: "d", g4: "ais", d4: "f", a4: "c", e4: "g" },
            { f5: "gis", h5: "dis", g5: "h", d5: "fis", a5: "cis", e5: "gis" },
            { f6: "a", h6: "e", g6: "c", d6: "g", a6: "d", e6: "a" },
            { f7: "ais", h7: "f", g7: "cis", d7: "gis", a7: "dis", e7: "ais" },
            { f8: "h", h8: "fis", g8: "d", d8: "a", a8: "e", e8: "h" },
            { f9: "c", h9: "g", g9: "dis", d9: "ais", a9: "f", e9: "c" },
            { f10: "cis", h10: "gis", g10: "e", d10: "h", a10: "fis", e10: "cis" },
            { f11: "d", h11: "a", g11: "f", d11: "c", a11: "g", e11: "d" },
            { f12: "dis", h12: "ais", g12: "fis", d12: "cis", a12: "gis", e12: "dis" },
            { f13: "e", h13: "h", g13: "g", d13: "d", a13: "a", e13: "e" },
            { f14: "f", h14: "c", g14: "gis", d14: "dis", a14: "ais", e14: "f" },
          ];
          return {
            howlerObject: {},
            notesHowler: [
              "f0",
              "f1",
              "f2",
              "f3",
              "f5",
              "f6",
              "f7",
              "f8",
              "f9",
              "f10",
              "f11",
              "f12",
              "f13",
              "f14",
              "h0",
              "h1",
              "h2",
              "h3",
              "h4",
              "h5",
              "h9",
              "g0",
              "g1",
              "g2",
              "g3",
              "g4",
              "d0",
              "d1",
              "d2",
              "d3",
              "d4",
              "d5",
              "a0",
              "a1",
              "a2",
              "a3",
              "a4",
              "a5",
              "e0",
              "e1",
              "e2",
              "e3",
              "e4",
              "e5",
            ],
            itemsArr: JSON.parse(JSON.stringify(e)),
            notesCollection: JSON.parse(JSON.stringify(e)),
            selectedNotes: Object.assign({}, t),
            itemsObj: {},
            keyPressShiftHandle: Object.assign({}, _.keyPressShiftHandle),
            keyPressHandle: Object.assign({}, _.keyPressHandle),
          };
        },
        created: function () {
          var t = this;
          (it.$on("soundChange", function (e) {
            (t.howlerDefine(e), it.$emit("loadSoundFiles", t.itemsObj, e));
          }),
            this.objectSounds());
        },
        methods: {
          howlerDefine: function (t) {
            for (var e = 0; e < this.notesHowler.length; e++) {
              var s = this.notesHowler[e];
              this.howlerObject[s] = new C["Howl"]({
                src: ["/lydfiler/guitar/".concat(t, "/") + s + ".mp3"],
              });
            }
            this.itemsObj = {
              f0: this.howlerObject.f0,
              f1: this.howlerObject.f1,
              f2: this.howlerObject.f2,
              f3: this.howlerObject.f3,
              f4: this.howlerObject.h9,
              f5: this.howlerObject.f5,
              f6: this.howlerObject.f6,
              f7: this.howlerObject.f7,
              f8: this.howlerObject.f8,
              f9: this.howlerObject.f9,
              f10: this.howlerObject.f10,
              f11: this.howlerObject.f11,
              f12: this.howlerObject.f12,
              f13: this.howlerObject.f13,
              f14: this.howlerObject.f14,
              h0: this.howlerObject.h0,
              h1: this.howlerObject.h1,
              h2: this.howlerObject.h2,
              h3: this.howlerObject.h3,
              h4: this.howlerObject.h4,
              h5: this.howlerObject.h5,
              h6: this.howlerObject.f1,
              h7: this.howlerObject.f2,
              h8: this.howlerObject.f3,
              h9: this.howlerObject.h9,
              h10: this.howlerObject.f5,
              h11: this.howlerObject.f6,
              h12: this.howlerObject.f7,
              h13: this.howlerObject.f8,
              h14: this.howlerObject.f9,
              g0: this.howlerObject.g0,
              g1: this.howlerObject.g1,
              g2: this.howlerObject.g2,
              g3: this.howlerObject.g3,
              g4: this.howlerObject.g4,
              g5: this.howlerObject.h1,
              g6: this.howlerObject.h2,
              g7: this.howlerObject.h3,
              g8: this.howlerObject.h4,
              g9: this.howlerObject.h5,
              g10: this.howlerObject.f1,
              g11: this.howlerObject.f2,
              g12: this.howlerObject.f3,
              g13: this.howlerObject.h9,
              g14: this.howlerObject.f5,
              d0: this.howlerObject.d0,
              d1: this.howlerObject.d1,
              d2: this.howlerObject.d2,
              d3: this.howlerObject.d3,
              d4: this.howlerObject.d4,
              d5: this.howlerObject.d5,
              d6: this.howlerObject.g1,
              d7: this.howlerObject.g2,
              d8: this.howlerObject.g3,
              d9: this.howlerObject.g4,
              d10: this.howlerObject.h1,
              d11: this.howlerObject.h2,
              d12: this.howlerObject.h3,
              d13: this.howlerObject.h4,
              d14: this.howlerObject.h5,
              a0: this.howlerObject.a0,
              a1: this.howlerObject.a1,
              a2: this.howlerObject.a2,
              a3: this.howlerObject.a3,
              a4: this.howlerObject.a4,
              a5: this.howlerObject.a5,
              a6: this.howlerObject.d1,
              a7: this.howlerObject.d2,
              a8: this.howlerObject.d3,
              a9: this.howlerObject.d4,
              a10: this.howlerObject.d5,
              a11: this.howlerObject.g1,
              a12: this.howlerObject.g2,
              a13: this.howlerObject.g3,
              a14: this.howlerObject.g4,
              e0: this.howlerObject.e0,
              e1: this.howlerObject.e1,
              e2: this.howlerObject.e2,
              e3: this.howlerObject.e3,
              e4: this.howlerObject.e4,
              e5: this.howlerObject.e5,
              e6: this.howlerObject.a1,
              e7: this.howlerObject.a2,
              e8: this.howlerObject.a3,
              e9: this.howlerObject.a4,
              e10: this.howlerObject.a5,
              e11: this.howlerObject.d1,
              e12: this.howlerObject.d2,
              e13: this.howlerObject.d3,
              e14: this.howlerObject.d4,
            };
          },
          objectSounds: function () {
            (this.howlerDefine("steel"), it.$emit("loadSoundFiles", this.itemsObj));
          },
        },
      },
      B = E,
      G = Object(d["a"])(B, L, P, !1, null, null, null),
      R = G.exports,
      $ = function () {
        var t = this;
        t._self._c;
        return t._m(0);
      },
      U = [
        function () {
          var t = this,
            e = t._self._c;
          return e("div", { staticClass: "headstock-wrap" }, [
            e("div", { staticClass: "headstock" }, [
              e("span", { staticClass: "headstock-circel-one" }),
              e("span", { staticClass: "headstock-circel-two" }),
              e("ul", { staticClass: "headstock-strings" }, [
                e("li", { staticClass: "headstock-string-f" }),
                e("li", { staticClass: "headstock-string-h" }),
                e("li", { staticClass: "headstock-string-g" }),
                e("li", { staticClass: "headstock-string-d" }),
                e("li", { staticClass: "headstock-string-a" }),
                e("li", { staticClass: "headstock-string-e" }),
              ]),
            ]),
          ]);
        },
      ],
      V = { name: "Headstock" },
      D = V,
      F = (s("ae62"), Object(d["a"])(D, $, U, !1, null, null, null)),
      W = F.exports;
    function z(t, e) {
      var s = Object.keys(t);
      if (Object.getOwnPropertySymbols) {
        var i = Object.getOwnPropertySymbols(t);
        (e &&
          (i = i.filter(function (e) {
            return Object.getOwnPropertyDescriptor(t, e).enumerable;
          })),
          s.push.apply(s, i));
      }
      return s;
    }
    function K(t) {
      for (var e = 1; e < arguments.length; e++) {
        var s = null != arguments[e] ? arguments[e] : {};
        e % 2
          ? z(Object(s), !0).forEach(function (e) {
              Object(m["a"])(t, e, s[e]);
            })
          : Object.getOwnPropertyDescriptors
            ? Object.defineProperties(t, Object.getOwnPropertyDescriptors(s))
            : z(Object(s)).forEach(function (e) {
                Object.defineProperty(t, e, Object.getOwnPropertyDescriptor(s, e));
              });
      }
      return t;
    }
    var I = R.data(),
      q = {
        name: "Neck",
        components: { Strings: M, SoundStorage: R, Headstock: W },
        data: function () {
          var t = window.translation.classicGuitar,
            e = t.url,
            s = t.noteData;
          return {
            url: e,
            intervalVar: null,
            isActiveNote: [],
            activeNoteWhite: [],
            activeNoteWhiteChar: "",
            activeNotesURL: [],
            activeNoteNamesUrl: {},
            previousStateURL: "",
            activeNoteNamesSecondStateURL: {},
            isActiveButtons: {
              isActiveMark: !1,
              isActiveReset: !1,
              isActiveTuner: !1,
              isActivePlayAll: !0,
            },
            notesArr: I.itemsArr,
            notesCollection: I.notesCollection,
            notesHTML: s,
            noteObj: I.itemsObj,
            currentSoundVersion: "classical",
            keyPressHandle: I.keyPressHandle,
            keyPressShiftHandle: I.keyPressShiftHandle,
            notesObj: { f: "", h: "", g: "", d: "", a: "", e: "" },
            similarNotesArr: [],
            previousPlayingSound: 0,
            previousPlayingSoundId: null,
            previousSoundsArrStorage: [],
            startTimer: 0,
            tunerNote: null,
            isTouchEvent: !1,
            keyEventStates: {},
            touchEventStates: {},
            checkPressedKeysTimeout: null,
          };
        },
        beforeMount: function () {
          var t = this;
          if (
            (this.$route.query.notes && (this.isActiveNote = this.$route.query.notes.split(".")),
            this.$route.query.inverted)
          ) {
            var e = this.$route.query.inverted.split(".");
            e.forEach(function (t) {
              I.notesCollection.filter(function (e, s) {
                e[t] && (I.itemsArr[s][t] = I.selectedNotes[e[t]].noteName);
              });
            });
          }
          if (this.$route.query.highlighted) {
            var s = this.$route.query.highlighted.split(".");
            s.forEach(function (e) {
              var s = I.selectedNotes[e].notes;
              ((t.activeNoteWhiteChar = e),
                t.notesArr.map(function (t) {
                  return (
                    Object.entries(t).forEach(function (i) {
                      var n = i[0];
                      i[1];
                      s.forEach(function (s) {
                        s === n && (t[n] = e);
                      });
                    }),
                    t
                  );
                }),
                t.toggleNoteNames(e));
            });
          }
        },
        beforeDestroy: function () {
          (document.removeEventListener("keydown", this.keyDown),
            document.removeEventListener("keyup", this.keyUp),
            window.removeEventListener("popstate", this.backButtonFunctionalityURL),
            window.removeEventListener("resize", this.handleResize));
        },
        mounted: function () {
          (this.isActiveNote.length >= 1 &&
            ((this.isActiveButtons.isActiveReset = !0),
            it.$emit("resetButtonToggle", this.isActiveButtons)),
            document.addEventListener("keydown", this.keyDown),
            document.addEventListener("keyup", this.keyUp),
            window.addEventListener("popstate", this.backButtonFunctionalityURL, !1),
            window.addEventListener("resize", this.handleResize),
            this.adjustFontSize());
        },
        created: function () {
          var t = this;
          (it.$on("buttonsHandle", function (e) {
            ((t.isActiveMark = e.isActiveMark),
              (t.isActiveButtons.isActiveMark = e.isActiveMark),
              (t.isActiveButtons.isActiveReset = e.isActiveReset),
              (t.isActiveButtons.isActiveTuner = e.isActiveTuner),
              (t.isActiveButtons.isActivePlayAll = e.isActivePlayAll));
          }),
            it.$on("clearNotesArray", function () {
              ((t.isActiveNote = []),
                (t.activeNotesURL = []),
                clearInterval(t.intervalVar),
                jQuery.ajax({
                  url: t.url,
                  type: "GET",
                  success: function () {
                    window.history.pushState("", "", this.url + "");
                  },
                  error: function () {
                    console.log("There was a problem with the request.");
                  },
                }));
            }),
            it.$on("playAllStrings", function () {
              t.playAllStrings();
            }),
            it.$on("showNotesFromControl", function (e, s) {
              ((t.activeNotesURL = e),
                (t.activeNoteWhite = e),
                (t.activeNoteWhiteChar = s),
                t.notesArr.map(function (t) {
                  return (
                    Object.entries(t).forEach(function (i) {
                      var n = i[0];
                      i[1];
                      e.forEach(function (e) {
                        e === n && (t[n] = s);
                      });
                    }),
                    t
                  );
                }),
                t.toggleNoteNames(s),
                jQuery.ajax({
                  url: ""
                    .concat(t.url, "?notes=")
                    .concat(t.isActiveNote.join("."), "&highlighted=")
                    .concat(Object.keys(t.activeNoteNamesUrl).join("."), "&inverted=")
                    .concat(Object.keys(t.activeNoteNamesSecondStateURL).join(".")),
                  type: "GET",
                  success: function (t) {
                    window.history.pushState("", "", this.url + "");
                  },
                  error: function () {
                    console.log("There was a problem with the request.");
                  },
                }),
                t.adjustFontSizeHighlighted());
            }),
            it.$on("clearNotesFromControl", function () {
              ((t.activeNotesURL = []), (t.activeNoteWhite = []), (t.activeNoteWhiteChar = ""));
            }),
            it.$on("soundSwitch", function (e) {
              (it.$emit("soundChange", e),
                t.isActiveButtons.isActiveTuner && t.playSound(t.tunerNote));
            }),
            it.$on("loadSoundFiles", function (e, s) {
              ((t.noteObj = e), (t.currentSoundVersion = s));
            }));
        },
        methods: {
          clickHandle: function (t, e, s, i) {
            if (this.isTouchEvent) this.isTouchEvent = !1;
            else {
              var n = this.activeNoteNamesUrl[s];
              (s === i ||
                n ||
                (this.isActiveNote.filter(function (e) {
                  return e === t;
                })[0] === t ||
                  e ||
                  this.notesArr.map(function (e) {
                    return (
                      Object.entries(e).forEach(function (s) {
                        var n = s[0];
                        t === n && (e[n] = i);
                      }),
                      e
                    );
                  }),
                delete this.activeNoteNamesSecondStateURL[t]),
                this.playSound(t, e, s));
            }
          },
          handleTouchStart: function (t, e, s, i) {
            var n = this;
            ((this.touchEventStates[t] = !0),
              (this.isTouchEvent = !1),
              clearTimeout(this.checkPressedKeysTimeout),
              (this.checkPressedKeysTimeout = setTimeout(function () {
                var o = Object.keys(n.touchEventStates).filter(function (t) {
                  return n.touchEventStates[t];
                }).length;
                o > 0 ? n.handleTouchEventsSimultaneous() : n.clickHandle(t, e, s, i);
              }, 30)),
              (this.isTouchEvent = !0));
          },
          handleTouchEnd: function (t) {
            this.touchEventStates[t] = !1;
          },
          shiftHandle: function (t, e, s) {
            var i = I.selectedNotes[s].noteName,
              n = I.selectedNotes[s].toggle;
            (this.isActiveNote.filter(function (e) {
              return e === t;
            })[0] === t ||
              e ||
              (this.notesArr.map(function (e) {
                return (
                  Object.entries(e).forEach(function (s) {
                    var n = s[0];
                    t === n && (e[n] = i);
                  }),
                  e
                );
              }),
              n &&
                (this.activeNoteNamesSecondStateURL = K(
                  K({}, Object(m["a"])({}, t, t)),
                  this.activeNoteNamesSecondStateURL,
                ))),
              this.playSound(t, e, i));
          },
          playSound: function (t, e, s) {
            var i = this.noteObj[t],
              n = this.isActiveNote,
              o = t.substr(0, 1) + 0,
              r = this.noteObj[o];
            if (((this.tunerNote = o), this.isActiveButtons.isActiveTuner)) {
              (clearInterval(this.intervalVar),
                this.isActiveNote.splice(0, this.isActiveNote.length));
              var a = r.play();
              (this.previousPlayingSoundId &&
                this.previousPlayingSound.fade(1, 0, 10, this.previousPlayingSoundId),
                (this.previousPlayingSoundId = a),
                (this.previousPlayingSound = i),
                it.$emit("shakeString", o),
                n.push(t.substr(0, 1) + 1));
              var c = this;
              this.intervalVar = setInterval(function () {
                ((a = r.play()),
                  (c.previousPlayingSoundId = a),
                  (c.previousPlayingSound = i),
                  it.$emit("shakeString", o));
              }, 3150);
            } else
              (Date.now() - this.startTimer > 30 &&
                this.previousPlayingSoundId &&
                this.previousPlayingSound.fade(1, 0, 10, this.previousPlayingSoundId),
                (this.startTimer = Date.now()),
                (this.previousPlayingSoundId = i.play()),
                it.$emit("shakeString", t),
                (this.previousPlayingSound = i));
            this.isActiveButtons.isActiveMark &&
              (this.adjustFontSizeSingleEl(t),
              n.filter(function (e) {
                return e === t;
              })[0] !== t
                ? (n.push(t), void 0 !== e && this.toggleNoteNames(s))
                : (n.splice(n.indexOf(t), 1), void 0 !== e && this.isMarkedRemoved(s)),
              this.isActiveNote.length >= 1
                ? ((this.isActiveButtons.isActiveReset = !0),
                  (this.isActiveButtons.isActivePlayAll = !0),
                  jQuery.ajax({
                    url: ""
                      .concat(this.url, "?notes=")
                      .concat(n.join("."), "&highlighted=")
                      .concat(Object.keys(this.activeNoteNamesUrl).join("."), "&inverted=")
                      .concat(Object.keys(this.activeNoteNamesSecondStateURL).join(".")),
                    type: "GET",
                    success: function (t) {
                      window.history.pushState("", "", this.url + "");
                    },
                    error: function () {
                      console.log("There was a problem with the request.");
                    },
                  }))
                : ((this.isActiveButtons.isActiveReset = !1),
                  (this.isActiveButtons.isActivePlayAll = !1),
                  jQuery.ajax({
                    url: this.url,
                    type: "GET",
                    success: function () {
                      window.history.pushState("", "", this.url + "");
                    },
                    error: function () {
                      console.log("There was a problem with the request.");
                    },
                  })),
              it.$emit("resetButtonToggle", this.isActiveButtons));
          },
          playAllStrings: function () {
            var t = this.currentSoundVersion,
              e = this.isActiveNote,
              s = (this.notesObj = { f: "", h: "", g: "", d: "", a: "", e: "" });
            function i(t) {
              var i = e.filter(function (e) {
                return e.slice(0, 1) === t.slice(0, 1);
              });
              (i.sort(function (t, e) {
                return parseInt(t.slice(1)) - parseInt(e.slice(1));
              }),
                (s[t.slice(0, 1)] = i.pop()));
            }
            (e.reduce(function (t, e) {
              return (i(e), t);
            }, []),
              (this.similarNotesArr = Object.values(s)));
            var n = this.similarNotesArr.filter(function (t) {
                return "" !== t;
              }),
              o = this.noteObj;
            (0 === n.length && (n = ["f1", "h1", "g1", "d1", "a1", "e1"]),
              n.reverse().forEach(function (e, s, i) {
                var n = o[e];
                setTimeout(function () {
                  var s = n.play();
                  (it.$emit("shakeString", e),
                    "electric" === t
                      ? (n.fade(1, 0.7, 100, s),
                        setTimeout(function () {
                          n.fade(0.7, 0, 3e3, s);
                        }, 100))
                      : n.fade(1, 0, 3e3, s));
                }, 50 * s);
              }));
          },
          keyDown: function (t) {
            var e = this;
            (this.keyPressHandle[t.keyCode] || this.keyPressShiftHandle[t.keyCode]) &&
              (t.preventDefault(),
              t.repeat ||
                (t.shiftKey
                  ? (this.keyEventStates[this.keyPressShiftHandle[t.keyCode]] = !0)
                  : (this.keyEventStates[this.keyPressHandle[t.keyCode]] = !0),
                clearTimeout(this.checkPressedKeysTimeout),
                (this.checkPressedKeysTimeout = setTimeout(function () {
                  var s = Object.keys(e.keyEventStates).filter(function (t) {
                    return e.keyEventStates[t];
                  }).length;
                  s > 1
                    ? e.checkKeysEventsSimultaneous()
                    : e.keyPressHandle[t.keyCode] && !t.shiftKey
                      ? e.playSound(e.keyPressHandle[t.keyCode])
                      : e.keyPressHandle[t.keyCode] && t.shiftKey
                        ? e.keyPressShiftHandle[t.keyCode]
                          ? e.playSound(e.keyPressShiftHandle[t.keyCode])
                          : e.keyPressShiftHandle[t.code] &&
                            e.playSound(e.keyPressShiftHandle[t.code])
                        : 32 === t.keyCode && e.playAllStrings();
                }, 30))));
          },
          keyUp: function (t) {
            t.shiftKey
              ? (this.keyEventStates[this.keyPressShiftHandle[t.keyCode]] = !1)
              : (this.keyEventStates[this.keyPressHandle[t.keyCode]] = !1);
          },
          checkKeysEventsSimultaneous: function () {
            var t = this,
              e = Object.keys(this.keyEventStates).filter(function (e) {
                return t.keyEventStates[e];
              }),
              s = [
                {
                  string: "string1",
                  codes: [
                    "f1",
                    "f2",
                    "f3",
                    "f4",
                    "f5",
                    "f6",
                    "f7",
                    "f8",
                    "f9",
                    "f10",
                    "f11",
                    "f12",
                  ],
                },
                {
                  string: "string2",
                  codes: [
                    "h1",
                    "h2",
                    "h3",
                    "h4",
                    "h5",
                    "h6",
                    "h7",
                    "h8",
                    "h9",
                    "h10",
                    "h11",
                    "h12",
                  ],
                },
                {
                  string: "string3",
                  codes: [
                    "g1",
                    "g2",
                    "g3",
                    "g4",
                    "g5",
                    "g6",
                    "g7",
                    "g8",
                    "g9",
                    "g10",
                    "g11",
                    "g12",
                  ],
                },
                {
                  string: "string4",
                  codes: [
                    "d1",
                    "d2",
                    "d3",
                    "d4",
                    "d5",
                    "d6",
                    "d7",
                    "d8",
                    "d9",
                    "d10",
                    "d11",
                    "d12",
                  ],
                },
                {
                  string: "string5",
                  codes: [
                    "a1",
                    "a2",
                    "a3",
                    "a4",
                    "a5",
                    "a6",
                    "a7",
                    "a8",
                    "a9",
                    "a10",
                    "a11",
                    "a12",
                  ],
                },
                {
                  string: "string6",
                  codes: ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "e10"],
                },
              ],
              i = [];
            (s.forEach(function (t) {
              t.string;
              var s = t.codes,
                n = s.filter(function (t) {
                  return e.includes(t);
                });
              n.length > 0 && i.push(n[n.length - 1]);
            }),
              i.forEach(function (e) {
                t.playSound(e);
              }));
          },
          handleTouchEventsSimultaneous: function () {
            var t = this,
              e = Object.keys(this.touchEventStates).filter(function (e) {
                return t.touchEventStates[e];
              }),
              s = [
                {
                  string: "string1",
                  notes: [
                    "f1",
                    "f2",
                    "f3",
                    "f4",
                    "f5",
                    "f6",
                    "f7",
                    "f8",
                    "f9",
                    "f10",
                    "f11",
                    "f12",
                    "f13",
                    "f14",
                  ],
                },
                {
                  string: "string2",
                  notes: [
                    "h1",
                    "h2",
                    "h3",
                    "h4",
                    "h5",
                    "h6",
                    "h7",
                    "h8",
                    "h9",
                    "h10",
                    "h11",
                    "h12",
                    "h13",
                    "h14",
                  ],
                },
                {
                  string: "string3",
                  notes: [
                    "g1",
                    "g2",
                    "g3",
                    "g4",
                    "g5",
                    "g6",
                    "g7",
                    "g8",
                    "g9",
                    "g10",
                    "g11",
                    "g12",
                    "g13",
                    "g14",
                  ],
                },
                {
                  string: "string4",
                  notes: [
                    "d1",
                    "d2",
                    "d3",
                    "d4",
                    "d5",
                    "d6",
                    "d7",
                    "d8",
                    "d9",
                    "d10",
                    "d11",
                    "d12",
                    "d13",
                    "d14",
                  ],
                },
                {
                  string: "string5",
                  notes: [
                    "a1",
                    "a2",
                    "a3",
                    "a4",
                    "a5",
                    "a6",
                    "a7",
                    "a8",
                    "a9",
                    "a10",
                    "a11",
                    "a12",
                    "a13",
                    "a14",
                  ],
                },
                {
                  string: "string6",
                  notes: [
                    "e1",
                    "e2",
                    "e3",
                    "e4",
                    "e5",
                    "e6",
                    "e7",
                    "e8",
                    "e9",
                    "e10",
                    "e11",
                    "e12",
                    "e13",
                    "e14",
                  ],
                },
              ],
              i = [];
            (s.forEach(function (t) {
              t.string;
              var s = t.notes,
                n = s.filter(function (t) {
                  return e.includes(t);
                });
              n.length > 0 && i.push(n[n.length - 1]);
            }),
              i.forEach(function (e) {
                t.playSound(e);
              }));
          },
          toggleNoteNames: function (t) {
            var e = this;
            switch (t) {
              case "des":
                delete this.activeNoteNamesUrl["cis"];
                break;
              case "es":
                delete this.activeNoteNamesUrl["dis"];
                break;
              case "as":
                delete this.activeNoteNamesUrl["gis"];
                break;
              case "ges":
                delete this.activeNoteNamesUrl["fis"];
                break;
              case "b":
                delete this.activeNoteNamesUrl["ais"];
                break;
              case "cis":
              case "dis":
              case "gis":
              case "fis":
              case "ais":
                this.isActiveNote.map(function (s) {
                  e.notesArr.map(function (i) {
                    Object.entries(i).forEach(function (i) {
                      var n = i[0],
                        o = i[1];
                      n === s &&
                        o === t &&
                        (e.activeNoteNamesUrl = K(
                          K({}, Object(m["a"])({}, t, t)),
                          e.activeNoteNamesUrl,
                        ));
                    });
                  });
                });
                break;
              default:
                break;
            }
          },
          isMarkedRemoved: function (t) {
            var e = this,
              s = this.isActiveNote.filter(function (t) {
                return e.activeNoteWhite.includes(t);
              });
            s.length < 1 && delete this.activeNoteNamesUrl[t];
          },
          extractHTML: function (t) {
            return this.notesHTML[t];
          },
          backButtonFunctionalityURL: function () {
            window.location.href = document.referrer;
          },
          handleResize: function () {
            this.$refs.scrollableElement.scrollLeft = 0;
          },
          adjustFontSizeHighlighted: function () {
            i["a"].nextTick(function () {
              document.querySelectorAll(".guitar-neck .show--note span").forEach(function (t) {
                var e = t.parentElement,
                  s = 15;
                t.style.fontSize = s + "px";
                while (t.scrollWidth > e.clientWidth && s > 9) (s--, (t.style.fontSize = s + "px"));
              });
            });
          },
          adjustFontSize: function () {
            document
              .querySelectorAll(".guitar-neck .active--note .note-name span")
              .forEach(function (t) {
                var e = t.parentElement,
                  s = 15;
                t.style.fontSize = s + "px";
                while (t.scrollWidth > e.clientWidth && s > 9) (s--, (t.style.fontSize = s + "px"));
              });
          },
          adjustFontSizeSingleEl: function (t) {
            i["a"].nextTick(function () {
              var e = ".note-".concat(t, " .note-name span"),
                s = document.querySelector(e);
              if (s) {
                var i = s.parentElement,
                  n = 15;
                s.style.fontSize = n + "px";
                while (s.scrollWidth > i.clientWidth && n > 9) (n--, (s.style.fontSize = n + "px"));
              }
            });
          },
        },
      },
      J = q,
      Q = (s("ff4c"), Object(d["a"])(J, y, O, !1, null, null, null)),
      X = Q.exports,
      Y = { name: "App", components: { Neck: X, Buttons: p } },
      Z = Y,
      tt = (s("1795"), s("92aa"), Object(d["a"])(Z, n, o, !1, null, null, null)),
      et = tt.exports,
      st = s("8c4f");
    (i["a"].use(st["a"]), (i["a"].config.productionTip = !1));
    var it = new i["a"](),
      nt = new st["a"]({ mode: "history", path: "*" });
    new i["a"]({
      router: nt,
      render: function (t) {
        return t(et);
      },
    }).$mount("#classic-guitar");
  },
  "6b3c": function (t, e, s) {
    "use strict";
    s("aa34");
  },
  "7e51": function (t, e, s) {},
  8664: function (t, e, s) {
    "use strict";
    s("a535");
  },
  "86e8": function (t, e, s) {
    "use strict";
    s("15f1");
  },
  "92aa": function (t, e, s) {
    "use strict";
    s("f4be");
  },
  a535: function (t, e, s) {},
  aa34: function (t, e, s) {},
  ae62: function (t, e, s) {
    "use strict";
    s("7e51");
  },
  b62e: function (t, e, s) {},
  f4be: function (t, e, s) {},
  ff4c: function (t, e, s) {
    "use strict";
    s("b62e");
  },
});
