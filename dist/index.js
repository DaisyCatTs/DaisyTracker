"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports2) {
    "use strict";
    var ALIAS = /* @__PURE__ */ Symbol.for("yaml.alias");
    var DOC = /* @__PURE__ */ Symbol.for("yaml.document");
    var MAP = /* @__PURE__ */ Symbol.for("yaml.map");
    var PAIR = /* @__PURE__ */ Symbol.for("yaml.pair");
    var SCALAR = /* @__PURE__ */ Symbol.for("yaml.scalar");
    var SEQ = /* @__PURE__ */ Symbol.for("yaml.seq");
    var NODE_TYPE = /* @__PURE__ */ Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports2.ALIAS = ALIAS;
    exports2.DOC = DOC;
    exports2.MAP = MAP;
    exports2.NODE_TYPE = NODE_TYPE;
    exports2.PAIR = PAIR;
    exports2.SCALAR = SCALAR;
    exports2.SEQ = SEQ;
    exports2.hasAnchor = hasAnchor;
    exports2.isAlias = isAlias;
    exports2.isCollection = isCollection;
    exports2.isDocument = isDocument;
    exports2.isMap = isMap;
    exports2.isNode = isNode;
    exports2.isPair = isPair;
    exports2.isScalar = isScalar;
    exports2.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity2.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity2.isNode(ctrl) || identity2.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity2.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity2.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity2.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity2.isNode(ctrl) || identity2.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity2.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity2.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity2.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity2.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity2.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity2.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity2.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity2.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity2.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity2.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity2.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports2.visit = visit;
    exports2.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error2) {
            onError(String(error2));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity2.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity2.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports2.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity2.isScalar(ref.node) || identity2.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error2 = new Error("Failed to resolve repeated object (this should not happen)");
              error2.source = source;
              throw error2;
            }
          }
        },
        sourceObjects
      };
    }
    exports2.anchorIsValid = anchorIsValid;
    exports2.anchorNames = anchorNames;
    exports2.createNodeAnchors = createNodeAnchors;
    exports2.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports2) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports2.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity2.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports2.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports2) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity2 = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity2.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity2.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports2.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports2) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity2 = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity2.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity2.isAlias(node) || identity2.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity2.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity2.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity2.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports2.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity2.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports2.Scalar = Scalar;
    exports2.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports2) {
    "use strict";
    var Alias = require_Alias();
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity2.isDocument(value))
        value = value.contents;
      if (identity2.isNode(value))
        return value;
      if (identity2.isPair(value)) {
        const map = ctx.schema[identity2.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity2.MAP] : Symbol.iterator in Object(value) ? schema[identity2.SEQ] : schema[identity2.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports2.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports2) {
    "use strict";
    var createNode = require_createNode();
    var identity2 = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity2.isNode(it) || identity2.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity2.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity2.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity2.isScalar(node) ? node.value : node;
        else
          return identity2.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity2.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity2.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity2.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity2.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports2.Collection = Collection;
    exports2.collectionFromPath = collectionFromPath;
    exports2.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports2) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports2.indentComment = indentComment;
    exports2.lineComment = lineComment;
    exports2.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports2) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text2, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text2;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text2.length <= endStep)
        return text2;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text2, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text2[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text2[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text2, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text2[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text2[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text2;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text2;
      if (onFold)
        onFold();
      let res = text2.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text2.length;
        if (fold === 0)
          res = `
${indent}${text2.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text2[fold]}\\`;
          res += `
${indent}${text2.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text2, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text2[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text2[++i];
        } else {
          do {
            ch = text2[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text2[start];
        }
      }
      return end;
    }
    exports2.FOLD_BLOCK = FOLD_BLOCK;
    exports2.FOLD_FLOW = FOLD_FLOW;
    exports2.FOLD_QUOTED = FOLD_QUOTED;
    exports2.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start, i);
                const code2 = json.substr(i + 2, 4);
                switch (code2) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code2.substr(0, 2) === "00")
                      str += "\\x" + code2.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start ? str + json.slice(start) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports2.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports2) {
    "use strict";
    var anchors = require_anchors();
    var identity2 = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity2.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity2.isScalar(node) || identity2.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity2.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity2.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity2.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity2.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity2.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports2.createStringifyContext = createStringifyContext;
    exports2.stringify = stringify;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity2.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity2.isCollection(key) || !identity2.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity2.isCollection(key) || (identity2.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity2.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity2.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity2.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity2.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports2.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports2) {
    "use strict";
    var node_process = require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn2(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports2.debug = debug;
    exports2.warn = warn2;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity2.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity2.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity2.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity2.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports2.addMergeToJSMap = addMergeToJSMap;
    exports2.isMergeKey = isMergeKey;
    exports2.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports2) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity2 = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity2.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity2.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports2.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports2) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity2 = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity2.NODE_TYPE, { value: identity2.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity2.isNode(key))
          key = key.clone(schema);
        if (identity2.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports2.Pair = Pair;
    exports2.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity2.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity2.isPair(item)) {
          const ik = identity2.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str2);
      }
      let str;
      if (lines.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity2.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity2.isPair(item)) {
          const ik = identity2.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity2.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines.push(str);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start;
          for (const line of lines)
            str += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports2.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports2) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity2.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity2.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity2.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity2.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity2.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity2.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity2.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity2.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports2.YAMLMap = YAMLMap;
    exports2.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity2.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports2.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports2) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity2.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity2.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity2.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity2.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports2.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity2.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports2.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports2) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports2.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports2.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports2.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports2) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports2.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports2.float = float;
    exports2.floatExp = floatExp;
    exports2.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports2) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports2.int = int;
    exports2.intHex = intHex;
    exports2.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports2) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports2.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports2.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports2) {
    "use strict";
    var node_buffer = require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str.substr(o, lineWidth);
          }
          str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports2.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity2.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity2.isPair(item))
            continue;
          else if (identity2.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity2.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports2.createPairs = createPairs;
    exports2.pairs = pairs;
    exports2.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity2.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity2.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports2.YAMLOMap = YAMLOMap;
    exports2.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports2.falseTag = falseTag;
    exports2.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f = str.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports2.float = float;
    exports2.floatExp = floatExp;
    exports2.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports2) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n2 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports2.int = int;
    exports2.intBin = intBin;
    exports2.intHex = intHex;
    exports2.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity2.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity2.isPair(pair) ? identity2.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity2.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports2.YAMLSet = YAMLSet;
    exports2.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports2) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports2.floatTime = floatTime;
    exports2.intTime = intTime;
    exports2.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports2) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports2.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports2) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports2.coreKnownTags = coreKnownTags;
    exports2.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity2.MAP, { value: map.map });
        Object.defineProperty(this, identity2.SCALAR, { value: string.string });
        Object.defineProperty(this, identity2.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports2.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity2.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports2.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports2) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity2.NODE_TYPE, { value: identity2.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity2.NODE_TYPE]: { value: identity2.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity2.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity2.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity2.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity2.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity2.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity2.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity2.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity2.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports2.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports2) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code2, message2) {
        super();
        this.name = name;
        this.code = code2;
        this.message = message2;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code2, message2) {
        super("YAMLParseError", pos, code2, message2);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code2, message2) {
        super("YAMLWarning", pos, code2, message2);
      }
    };
    var prettifyError = (src, lc) => (error2) => {
      if (error2.pos[0] === -1)
        return;
      error2.linePos = error2.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error2.linePos[0];
      error2.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error2.linePos[1];
        if (end?.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error2.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports2.YAMLError = YAMLError;
    exports2.YAMLParseError = YAMLParseError;
    exports2.YAMLWarning = YAMLWarning;
    exports2.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports2) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports2.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports2) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports2.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports2) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports2.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity2.isScalar(a) && identity2.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports2.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports2) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports2.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports2) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports2.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports2) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports2.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity2.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports2.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message2 = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message2);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity2.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports2.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message2 = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message2);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message2 = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message2);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message2 = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message2);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error2 = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error2 === -1)
            error2 = offset + i;
        }
      }
      if (error2 !== -1)
        onError(error2, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message2 = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message2);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message2 = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message2);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports2.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports2) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code2, msg) => onError(offset + rel, code2, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line = /(.*?)\r?\n/sy;
      let match = line.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep = " ";
      let pos = line.lastIndex;
      while (match = line.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + lm;
          sep = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code2 = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code2);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports2.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports2) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity2.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity2.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity2.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error2) {
        const msg = error2 instanceof Error ? error2.message : String(error2);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity2.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity2.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity2.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity2.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports2.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports2) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports2.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports2) {
    "use strict";
    var Alias = require_Alias();
    var identity2 = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error2) {
            const message2 = error2 instanceof Error ? error2.message : String(error2);
            onError(token, "RESOURCE_EXHAUSTION", message2);
          }
          break;
        default: {
          const message2 = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message2);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity2.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports2.composeEmptyNode = composeEmptyNode;
    exports2.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports2) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports2.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports2) {
    "use strict";
    var node_process = require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity2 = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code2, message2, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code2, message2));
          else
            this.errors.push(new errors.YAMLParseError(pos, code2, message2));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity2.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity2.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message2, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message2, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error2 = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error2);
            else
              this.doc.errors.push(error2);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports2.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports2) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code2, message2) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code2, message2);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code2, message2);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports2.createScalarToken = createScalarToken;
    exports2.resolveAsScalar = resolveAsScalar;
    exports2.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports2) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports2.stringify = stringify;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports2) {
    "use strict";
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports2.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports2) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports2.createScalarToken = cstScalar.createScalarToken;
    exports2.resolveAsScalar = cstScalar.resolveAsScalar;
    exports2.setScalarValue = cstScalar.setScalarValue;
    exports2.stringify = cstStringify.stringify;
    exports2.visit = cstVisit.visit;
    exports2.BOM = BOM;
    exports2.DOCUMENT = DOCUMENT;
    exports2.FLOW_END = FLOW_END;
    exports2.SCALAR = SCALAR;
    exports2.isCollection = isCollection;
    exports2.isScalar = isScalar;
    exports2.prettyToken = prettyToken;
    exports2.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports2) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports2.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports2) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports2.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports2) {
    "use strict";
    var node_process = require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list2, type) {
      for (let i = 0; i < list2.length; ++i)
        if (list2[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list2) {
      for (let i = 0; i < list2.length; ++i) {
        switch (list2[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message2 = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message: message2, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error2) {
        const token = error2 ?? this.stack.pop();
        if (!token) {
          const message2 = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message: message2 };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports2.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports2) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity2 = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse2(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity2.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports2.parse = parse2;
    exports2.parseAllDocuments = parseAllDocuments;
    exports2.parseDocument = parseDocument;
    exports2.stringify = stringify;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports2) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports2.Composer = composer.Composer;
    exports2.Document = Document.Document;
    exports2.Schema = Schema.Schema;
    exports2.YAMLError = errors.YAMLError;
    exports2.YAMLParseError = errors.YAMLParseError;
    exports2.YAMLWarning = errors.YAMLWarning;
    exports2.Alias = Alias.Alias;
    exports2.isAlias = identity2.isAlias;
    exports2.isCollection = identity2.isCollection;
    exports2.isDocument = identity2.isDocument;
    exports2.isMap = identity2.isMap;
    exports2.isNode = identity2.isNode;
    exports2.isPair = identity2.isPair;
    exports2.isScalar = identity2.isScalar;
    exports2.isSeq = identity2.isSeq;
    exports2.Pair = Pair.Pair;
    exports2.Scalar = Scalar.Scalar;
    exports2.YAMLMap = YAMLMap.YAMLMap;
    exports2.YAMLSeq = YAMLSeq.YAMLSeq;
    exports2.CST = cst;
    exports2.Lexer = lexer.Lexer;
    exports2.LineCounter = lineCounter.LineCounter;
    exports2.Parser = parser.Parser;
    exports2.parse = publicApi.parse;
    exports2.parseAllDocuments = publicApi.parseAllDocuments;
    exports2.parseDocument = publicApi.parseDocument;
    exports2.stringify = publicApi.stringify;
    exports2.visit = visit.visit;
    exports2.visitAsync = visit.visitAsync;
  }
});

// src/errors.ts
var DaisyTrackerError = class extends Error {
  kind;
  retryable;
  constructor(message2, options) {
    super(message2);
    this.name = "DaisyTrackerError";
    this.kind = options.kind;
    this.retryable = Boolean(options.retryable);
    if (options.cause !== void 0) {
      this.cause = options.cause;
    }
  }
};
function isDaisyTrackerError(error2) {
  return error2 instanceof DaisyTrackerError;
}
function shouldWarnOnly(error2) {
  return isDaisyTrackerError(error2) && (error2.kind === "delivery" || error2.kind === "github");
}
function redactSecrets(value, secrets = []) {
  let redacted = redactWebhookUrl(value);
  for (const secret of secrets) {
    if (secret) {
      redacted = redacted.split(secret).join("***");
    }
  }
  redacted = redacted.replace(/(authorization:\s*bearer\s+)[^\s,;]+/gi, "$1***");
  redacted = redacted.replace(/(bearer\s+)[a-z0-9_.-]+/gi, "$1***");
  return redacted;
}
function redactWebhookUrl(value) {
  return value.replace(/(\/api(?:\/v\d+)?\/webhooks\/\d+\/)[^/?\s"']+/gi, "$1***");
}

// src/components.ts
var IS_COMPONENTS_V2 = 1 << 15;
var DISCORD_LIMITS = {
  /** Characters across every Text Display in one message. */
  messageText: 4e3,
  /** Components in one message, nested ones included. */
  messageComponents: 40,
  buttonLabel: 80,
  buttonsPerRow: 5,
  textsPerSection: 3,
  url: 512,
  username: 80,
  threadName: 100
};
function text(content) {
  return { content, type: 10 };
}
function separator(options = {}) {
  return {
    divider: options.divider ?? true,
    spacing: options.spacing === "large" ? 2 : 1,
    type: 14
  };
}
function thumbnail(url, description) {
  return {
    ...description ? { description: description.slice(0, 1024) } : {},
    media: { url },
    type: 11
  };
}
function section(texts, accessory) {
  return { accessory, components: texts, type: 9 };
}
function linkButton(label, url) {
  return {
    label: truncate(label, DISCORD_LIMITS.buttonLabel),
    style: 5,
    type: 2,
    url
  };
}
function actionRow(buttons) {
  return { components: buttons, type: 1 };
}
function container(components, accentColor) {
  return {
    ...accentColor === void 0 ? {} : { accent_color: accentColor },
    components,
    type: 17
  };
}
function countComponents(components) {
  let count = 0;
  for (const component of components) {
    count += 1;
    const nested = component.components;
    if (Array.isArray(nested)) {
      count += countComponents(nested);
    }
    if (component.accessory) {
      count += 1;
    }
  }
  return count;
}
function textLength(components) {
  let length = 0;
  for (const component of components) {
    const typed = component;
    if (typed.type === 10 && typeof typed.content === "string") {
      length += typed.content.length;
    }
    if (Array.isArray(typed.components)) {
      length += textLength(typed.components);
    }
  }
  return length;
}
function validateMessage(message2) {
  const fail = (reason) => {
    throw new DaisyTrackerError(`Refusing to send an invalid Discord message: ${reason}`, {
      kind: "internal"
    });
  };
  if ((message2.flags & IS_COMPONENTS_V2) === 0) fail("the Components V2 flag is missing.");
  if (message2.components.length === 0) fail("it has no components.");
  if (message2.username && message2.username.length > DISCORD_LIMITS.username) {
    fail(`the username is longer than ${DISCORD_LIMITS.username} characters.`);
  }
  const components = countComponents(message2.components);
  if (components > DISCORD_LIMITS.messageComponents) {
    fail(`${components} components (limit ${DISCORD_LIMITS.messageComponents}).`);
  }
  const length = textLength(message2.components);
  if (length > DISCORD_LIMITS.messageText) {
    fail(`${length} text characters (limit ${DISCORD_LIMITS.messageText}).`);
  }
  const visit = (component) => {
    const typed = component;
    if (typed.type === 10 && !typed.content?.trim()) fail("a text display is empty.");
    if (typed.type === 17 && !typed.components?.length) fail("a container is empty.");
    if (typed.type === 9) {
      const count = typed.components?.length ?? 0;
      if (count < 1 || count > DISCORD_LIMITS.textsPerSection) fail("a section needs 1-3 texts.");
      if (!typed.accessory) fail("a section has no accessory.");
    }
    if (typed.type === 1) {
      const count = typed.components?.length ?? 0;
      if (count < 1 || count > DISCORD_LIMITS.buttonsPerRow)
        fail("an action row needs 1-5 buttons.");
    }
    if (typed.type === 2) {
      if (!typed.label || typed.label.length > DISCORD_LIMITS.buttonLabel)
        fail("bad button label.");
      if (!typed.url || !isHttpUrl(typed.url) || typed.url.length > DISCORD_LIMITS.url) {
        fail("a link button needs an http(s) URL under 512 characters.");
      }
    }
    for (const child of typed.components ?? []) visit(child);
    if (typed.accessory) visit(typed.accessory);
  };
  for (const component of message2.components) visit(component);
}
function isHttpUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
function truncate(value, limit) {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, Math.max(0, limit - 1)).trimEnd()}\u2026`;
}

// src/text.ts
function escapeMarkdown(value) {
  return value.replace(/[\\*_~`|[\]<>]/g, "\\$&").replace(/^(#{1,3}\s|-#\s|>\s|[-*+]\s|\d+\.\s)/, "\\$1").replace(/@(everyone|here)/gi, "@\u200B$1");
}
function softenMarkdown(value) {
  return value.replace(/<!--[\s\S]*?-->/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1").replace(
    /<\/?(?:br|p|div|span|details|summary|img|sub|sup|kbd|b|i|em|strong|a)\b[^>\n]*>/gi,
    ""
  ).replace(/^\s{0,3}#{1,6}\s+/gm, "").replace(/^\s*>\s?/gm, "").replace(/@(everyone|here)/gi, "@\u200B$1");
}
function code(value) {
  return `\`${value.replace(/`/g, "\u02CB")}\``;
}
function truncate2(value, limit) {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, Math.max(0, limit - 1)).trimEnd()}\u2026`;
}
function firstLine(value) {
  return value.split("\n")[0]?.trim() || "(no commit message)";
}
function shortSha(sha = "") {
  return sha.slice(0, 7) || "unknown";
}
function formatNumber(value) {
  return value.toLocaleString("en-US");
}
function plural(count, noun, pluralNoun = `${noun}s`) {
  return `${formatNumber(count)} ${count === 1 ? noun : pluralNoun}`;
}
function unixTime(value) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(time) ? Math.floor(time / 1e3) : void 0;
}
var TYPE_LABELS = {
  build: "Build",
  chore: "Chore",
  ci: "CI",
  docs: "Docs",
  feat: "Feature",
  fix: "Fix",
  perf: "Performance",
  refactor: "Refactor",
  revert: "Revert",
  style: "Style",
  test: "Tests"
};
function conventionalTitle(value) {
  const line = firstLine(value);
  const match = line.match(/^(\w+)(?:\(([^)]+)\))?(!)?:\s+(.+)$/);
  const type = match?.[1]?.toLowerCase();
  const typeLabel = type ? TYPE_LABELS[type] : void 0;
  if (!match?.[4] || !typeLabel) {
    return { breaking: false, subject: capitalise(line) };
  }
  const breaking = Boolean(match[3]) || /BREAKING[ -]CHANGE:/.test(value);
  const parts = [typeLabel, match[2]?.trim(), breaking ? "Breaking" : void 0].filter(
    (part) => Boolean(part)
  );
  return { breaking, label: parts.join(" \xB7 "), subject: capitalise(match[4].trim()), type };
}
function summaryParagraph(body, limit = 260) {
  if (!body) {
    return void 0;
  }
  const paragraphs = body.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  for (const paragraph of paragraphs) {
    const lines = paragraph.split("\n").filter((line) => line.trim());
    const prose = lines.filter(
      (line) => !/^\s{0,3}#{1,6}\s/.test(line) && !/^\s*[-*]\s+\[[ xX]\]/.test(line) && !/^\s*\|/.test(line) && !/^\s*```/.test(line) && !/^\s*(---|\*\*\*)\s*$/.test(line)
    );
    if (prose.length === 0) {
      continue;
    }
    const text2 = softenMarkdown(prose.join("\n")).trim();
    if (text2) {
      return firstSentences(text2, limit);
    }
  }
  return void 0;
}
function firstSentences(text2, limit) {
  const lead = text2.split(/\s{2,}(?=\*\*[^*\n]{1,40}:?\*\*)/)[0] ?? text2;
  if (lead.length <= limit) {
    return lead.trim();
  }
  const sentences = lead.split(/(?<=[.!?])\s+/);
  let result = "";
  for (const sentence of sentences) {
    const next = result ? `${result} ${sentence}` : sentence;
    if (next.length > limit) break;
    result = next;
  }
  return result.trim() || truncate2(lead, limit);
}
function testEvidence(body) {
  if (!body) {
    return void 0;
  }
  const found = [];
  for (const match of body.matchAll(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)\s+tests?\b/gi)) {
    const passed = toNumber(match[1]) ?? 0;
    const total = toNumber(match[2]) ?? passed;
    found.push({ failed: Math.max(0, total - passed), passed });
  }
  for (const match of body.matchAll(
    /gate:\w+[^\n\d]{0,40}?(\d[\d,]*)\s*\/\s*(\d[\d,]*)(?!\d|,\d|\s*tests?\b)/gi
  )) {
    found.push({ failed: toNumber(match[2]), passed: toNumber(match[1]) ?? 0 });
  }
  for (const match of body.matchAll(
    /(\d[\d,]*)\s+(?:tests?\s+)?pass(?:ed|ing|es)?\b(?:[^\n\d]{0,12}(\d[\d,]*)\s+fail(?:ed|ing|ures?)?)?/gi
  )) {
    found.push({ failed: toNumber(match[2]), passed: toNumber(match[1]) ?? 0 });
  }
  for (const match of body.matchAll(/(\d[\d,]*)\s+tests?\b(?!\s+(?:pass|fail))/gi)) {
    found.push({ passed: toNumber(match[1]) ?? 0 });
  }
  return found.filter((evidence) => evidence.passed > 0).sort((left, right) => right.passed - left.passed)[0];
}
function testsChip(tests) {
  if (tests.failed === void 0) {
    return `\u2705 **${formatNumber(tests.passed)}** tests passed`;
  }
  const total = formatNumber(tests.passed + tests.failed);
  return `${tests.failed > 0 ? "\u274C" : "\u2705"} Tests **${formatNumber(tests.passed)}/${total}**`;
}
function toNumber(value) {
  if (value === void 0) return void 0;
  const parsed = Number.parseInt(value.replace(/,/g, ""), 10);
  return Number.isFinite(parsed) ? parsed : void 0;
}
function capitalise(value) {
  return value ? value[0]?.toUpperCase() + value.slice(1) : value;
}

// src/card.ts
var ACCENTS = {
  /** Approved review: teal, apart from the green of a new pull request. */
  approved: 1357990,
  /** Closed without merging, deleted refs: vivid orange, apart from the red of a failure. */
  closed: 15763518,
  deleted: 15763518,
  dependency: 9133302,
  draft: 7240690,
  failed: 15680580,
  forced: 16096779,
  issue: 14922561,
  merged: 9000933,
  opened: 3055683,
  push: 3113463,
  release: 2278750,
  review: 16096779
};
var SUMMARY_LIMIT = 400;
var CONTINUATION_LIMIT = 3600;
var SAFETY_MARGIN = 120;
function renderCard(spec, config) {
  const accent = config.color ?? spec.accent;
  const headTexts = [
    text(
      `${spec.eyebrow ? `-# ${spec.eyebrow}
` : ""}### ${truncate2(config.title || spec.title, 220)}`
    ),
    ...spec.summary ? [text(truncate2(spec.summary, SUMMARY_LIMIT))] : [],
    text(`-# ${spec.meta}`)
  ];
  const header = spec.icon ? [section(headTexts, thumbnail(spec.icon.url, spec.icon.description))] : headTexts;
  const buttons = spec.buttons.filter((button) => isHttpUrl(button.url)).filter((button) => button.url.length <= DISCORD_LIMITS.url).slice(0, DISCORD_LIMITS.buttonsPerRow).map((button) => linkButton(button.label, button.url));
  const head = [
    ...header,
    ...spec.facts || spec.blocks.length ? [separator()] : [],
    ...spec.facts ? [text(spec.facts)] : []
  ];
  const tail = buttons.length ? [separator({ divider: false }), actionRow(buttons)] : [];
  let budget = DISCORD_LIMITS.messageText - textLength(head) - SAFETY_MARGIN;
  const firstBlocks = [];
  const overflow = [];
  for (const block of spec.blocks) {
    if (overflow.length === 0 && block.length <= budget) {
      firstBlocks.push(block);
      budget -= block.length;
    } else {
      overflow.push(...block.split("\n"));
    }
  }
  const first = container(
    [
      ...head,
      // A small gap between blocks, but never right after the divider that opens the body.
      ...firstBlocks.flatMap(
        (block, index) => index === 0 && !spec.facts ? [text(block)] : [separator({ divider: false }), text(block)]
      ),
      ...tail
    ],
    accent
  );
  const continuation = chunkLines(overflow, CONTINUATION_LIMIT).map(
    (chunk) => container(
      [text(`-# continued \xB7 ${truncate2(stripMarkdown(spec.title), 80)}`), text(chunk)],
      accent
    )
  );
  const messages = [first, ...continuation].map(
    (card, index) => message(card, config, index === 0 ? spec.icon : void 0, index === 0, spec.sender)
  );
  return capMessages(messages, config.maxMessages);
}
function chunkLines(lines, limit) {
  const chunks = [];
  let current = "";
  for (const raw of lines) {
    const line = truncate2(raw, limit);
    const next = current ? `${current}
${line}` : line;
    if (next.length <= limit) {
      current = next;
    } else {
      chunks.push(current);
      current = line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}
function message(card, config, icon, first, sender) {
  return {
    allowed_mentions: config.suppressMentions ? { parse: [] } : void 0,
    avatar_url: isHttpUrl(config.avatarUrl) ? config.avatarUrl : isHttpUrl(sender?.avatar) ? sender.avatar : void 0,
    components: [card],
    ...icon?.file ? { files: [icon.file] } : {},
    flags: IS_COMPONENTS_V2,
    // Only the first message may create a forum thread; the rest are sent into it.
    thread_name: first && config.threadName ? truncate2(config.threadName, DISCORD_LIMITS.threadName) : void 0,
    username: config.username || sender?.name ? truncate2(config.username || sender?.name || "", DISCORD_LIMITS.username) : void 0
  };
}
function capMessages(messages, max) {
  if (messages.length <= max) return messages;
  const kept = messages.slice(0, max);
  const card = kept.at(-1)?.components[0];
  card?.components.push(text(`-# Stopped after ${plural(max, "message")}; the rest is on GitHub.`));
  return kept;
}
function stripMarkdown(value) {
  return value.replace(/[*_`~#]/g, "");
}

// src/language-data.ts
var LANGUAGES = [
  { color: 15523518, name: "Roff", type: "markup" },
  { color: 3700253, name: "2-Dimensional Array", type: "data" },
  { color: 2697513, name: "JSON", type: "data" },
  { color: 17033, name: "4D", type: "programming" },
  { color: 6504590, name: "Genero 4gl", type: "programming" },
  { color: 3413768, name: "Forth", type: "programming" },
  { color: 251, name: "Raku", type: "programming" },
  { color: 10529415, name: "TI Program", type: "programming" },
  { color: 2377590, name: "CoffeeScript", type: "programming" },
  { color: 15851610, icon: "javascript", name: "JavaScript", type: "programming" },
  { color: 4823174, name: "LiveScript", type: "programming" },
  { color: 7228435, name: "Assembly", type: "programming" },
  { color: 15214411, name: "ABAP", type: "programming" },
  { color: 5793266, name: "ABNF", type: "data" },
  { color: 2240846, name: "ROS Interface", type: "data" },
  { color: 194700, name: "Ada", type: "programming" },
  { color: 24748, name: "XML", type: "data" },
  { color: 1728401, name: "Stata", type: "programming" },
  { color: 7577797, name: "AsciiDoc", type: "prose" },
  { color: 14994584, name: "Tcl", type: "programming" },
  { color: 16387840, name: "Adobe Font Metrics", type: "data" },
  { color: 3233381, name: "Agda", type: "programming" },
  { color: 6657209, name: "AutoHotkey", type: "programming" },
  { color: 3468139, name: "AIDL", type: "programming" },
  { color: 11098032, name: "AspectJ", type: "programming" },
  { color: 6557688, name: "Aiken", type: "programming" },
  { color: 3842741, name: "AL", type: "programming" },
  { color: 170179, name: "Perl", type: "programming" },
  { color: 1395705, name: "Aleo", type: "programming" },
  { color: 13754587, name: "ALGOL", type: "programming" },
  { color: 6604800, name: "Alloy", type: "programming" },
  { color: 15134651, name: "AMPL", type: "programming" },
  { color: 13096924, name: "AngelScript", type: "programming" },
  { color: 2239543, name: "Unity3D Asset", type: "data" },
  { color: 16721566, name: "Antlers", type: "markup" },
  { color: 13705511, name: "ApacheConf", type: "data" },
  { color: 1546176, name: "Apex", type: "programming" },
  { color: 2804904, name: "API Blueprint", type: "markup" },
  { color: 5931364, name: "APL", type: "programming" },
  { color: 12073368, name: "Erlang", type: "programming" },
  { color: 1056543, name: "AppleScript", type: "programming" },
  { color: 11152126, name: "Arc", type: "programming" },
  { color: 5793266, name: "DNS Zone", type: "data" },
  { color: 15605264, name: "Pyret", type: "programming" },
  { color: 8923919, name: "ActionScript", type: "programming" },
  { color: 9699583, name: "ASP.NET", type: "programming" },
  { color: 12179967, name: "AGS Script", type: "programming" },
  { color: 5793266, name: "Public Key", type: "data" },
  { color: 4175499, name: "Common Lisp", type: "programming" },
  { color: 5594661, name: "ABAP CDS", type: "programming" },
  { color: 12179897, name: "KoLmafia ASH", type: "programming" },
  { color: 5793266, name: "ASL", type: "programming" },
  { color: 5793266, name: "ASN.1", type: "data" },
  { color: 6963453, name: "Classic ASP", type: "programming" },
  { color: 16734723, name: "Astro", type: "markup" },
  { color: 16711680, name: "Asymptote", type: "programming" },
  { color: 5793266, name: "LTspice Symbol", type: "data" },
  { color: 1848658, name: "AutoIt", type: "programming" },
  { color: 10273076, name: "Augeas", type: "programming" },
  { color: 12783259, name: "Awk", type: "programming" },
  { color: 4022551, name: "TeX", type: "markup" },
  { color: 16639, name: "Avro IDL", type: "data" },
  { color: 5201301, icon: "php", name: "PHP", type: "programming" },
  { color: 696575, name: "NetLinx", type: "programming" },
  { color: 7634858, name: "NetLinx+ERB", type: "programming" },
  { color: 14317158, name: "B", type: "programming" },
  { color: 3089712, name: "Brainfuck", type: "programming" },
  { color: 5793266, name: "Limbo", type: "programming" },
  { color: 16732160, name: "Ballerina", type: "programming" },
  { color: 11032055, name: "BAML", type: "programming" },
  { color: 58623, name: "B4X", type: "programming" },
  { color: 16711680, name: "BASIC", type: "programming" },
  { color: 32896, name: "QuickBASIC", type: "programming" },
  { color: 8814001, name: "VBA", type: "programming" },
  { color: 2909011, name: "Visual Basic 6.0", type: "programming" },
  { color: 1317577, name: "FreeBASIC", type: "programming" },
  { color: 9035857, name: "Shell", type: "programming" },
  { color: 12710190, name: "Batchfile", type: "programming" },
  { color: 48356, name: "BitBake", type: "programming" },
  { color: 65454, name: "BlitzBasic", type: "programming" },
  { color: 14374997, name: "Clojure", type: "programming" },
  { color: 13303618, name: "BBCode", type: "markup" },
  { color: 5793266, name: "Glyph Bitmap Distribution Format", type: "data" },
  { color: 14342360, name: "PLSQL", type: "programming" },
  { color: 1417532, name: "Berry", type: "programming" },
  { color: 5793266, name: "Befunge", type: "programming" },
  { color: 10825550, name: "Beef", type: "programming" },
  { color: 5793266, name: "HyPhy", type: "programming" },
  { color: 5348026, name: "Bicep", type: "programming" },
  { color: 4942923, name: "Yacc", type: "programming" },
  { color: 16208447, name: "Blade", type: "markup" },
  { color: 3507428, name: "Blueprint", type: "markup" },
  { color: 13460480, name: "BlitzMax", type: "programming" },
  { color: 13942465, name: "Boo", type: "programming" },
  { color: 13111200, name: "Boogie", type: "programming" },
  { color: 2846823, name: "BQN", type: "programming" },
  { color: 3099307, name: "KiCad Legacy Layout", type: "data" },
  { color: 5793266, name: "Eagle", type: "data" },
  { color: 5793266, name: "Zeek", type: "programming" },
  { color: 6696337, name: "Brightscript", type: "programming" },
  { color: 16034369, name: "Bru", type: "markup" },
  { color: 1188412, name: "Bluespec", type: "programming" },
  { color: 6728379, name: "BrighterScript", type: "programming" },
  { color: 5595820, name: "Bikeshed", type: "markup" },
  { color: 8473804, name: "1C Enterprise", type: "programming" },
  { color: 5793266, name: "BibTeX Style", type: "programming" },
  { color: 27647, name: "BuildStream", type: "data" },
  { color: 7345430, icon: "ruby", name: "Ruby", type: "programming" },
  { color: 7787125, name: "Starlark", type: "programming" },
  { color: 5592405, name: "C", type: "programming" },
  { color: 15944573, icon: "cpp", name: "C++", type: "programming" },
  { color: 5793266, name: "Cpp-ObjDump", type: "data" },
  { color: 5793266, name: "C-ObjDump", type: "data" },
  { color: 2450411, name: "C3", type: "programming" },
  { color: 4732005, name: "Cabal Config", type: "data" },
  { color: 2274872, name: "Caddyfile", type: "data" },
  { color: 16730696, name: "Cairo", type: "programming" },
  { color: 7558621, icon: "csharp", name: "C#", type: "programming" },
  { color: 12855079, name: "Cap'n Proto", type: "programming" },
  { color: 2236962, name: "Carbon", type: "programming" },
  { color: 5793266, name: "COBOL", type: "programming" },
  { color: 61323, name: "Cadence", type: "programming" },
  { color: 14487808, name: "Wolfram Language", type: "programming" },
  { color: 37585, name: "CAP CDS", type: "programming" },
  { color: 14656821, name: "Ceylon", type: "programming" },
  { color: 15543510, name: "ColdFusion", type: "programming" },
  { color: 1076649, name: "HAProxy", type: "data" },
  { color: 13753312, name: "INI", type: "data" },
  { color: 3502757, icon: "python", name: "Python", type: "programming" },
  { color: 11193952, name: "HLSL", type: "programming" },
  { color: 5793266, name: "Charity", type: "programming" },
  { color: 4209216, name: "xBase", type: "programming" },
  { color: 9291327, name: "Chapel", type: "programming" },
  { color: 6180998, name: "Haskell", type: "programming" },
  { color: 5793266, name: "CIL", type: "data" },
  { color: 7370101, name: "Circom", type: "programming" },
  { color: 13421823, name: "Cirru", type: "programming" },
  { color: 34443, name: "Cangjie", type: "programming" },
  { color: 4161536, name: "ChucK", type: "programming" },
  { color: 5793266, name: "Cool", type: "programming" },
  { color: 5588735, name: "Clarity", type: "programming" },
  { color: 15001331, name: "Click", type: "programming" },
  { color: 41728, name: "CLIPS", type: "programming" },
  { color: 4343955, name: "ObjectScript", type: "programming" },
  { color: 6088192, name: "OpenEdge ABL", type: "programming" },
  { color: 2485, name: "Clue", type: "programming" },
  { color: 14389278, name: "Clarion", type: "programming" },
  { color: 14300212, name: "CMake", type: "programming" },
  { color: 13765376, name: "Gerber Image", type: "data" },
  { color: 13667570, name: "G-code", type: "programming" },
  { color: 13191497, name: "SmPL", type: "programming" },
  { color: 5793266, name: "DIGITAL Command Language", type: "programming" },
  { color: 5793266, name: "CoNLL-U", type: "data" },
  { color: 3689812, name: "Dockerfile", type: "programming" },
  { color: 14768681, name: "Cooklang", type: "markup" },
  { color: 13678220, name: "Rocq Prover", type: "programming" },
  { color: 11587150, name: "Component Pascal", type: "programming" },
  { color: 24721, name: "CQL", type: "programming" },
  { color: 256, name: "Crystal", type: "programming" },
  { color: 5793266, name: "Checksums", type: "data" },
  { color: 5793266, name: "Creole", type: "prose" },
  { color: 5859078, name: "Smalltalk", type: "programming" },
  { color: 16738304, name: "GSC", type: "programming" },
  { color: 1710618, name: "Csound Document", type: "programming" },
  { color: 14896166, icon: "html", name: "HTML", type: "markup" },
  { color: 5793266, name: "Kusto", type: "data" },
  { color: 2377590, name: "CSON", type: "data" },
  { color: 6697881, icon: "css", name: "CSS", type: "markup" },
  { color: 2323270, name: "CSV", type: "data" },
  { color: 3242182, icon: "typescript", name: "TypeScript", type: "programming" },
  { color: 3821114, name: "Cuda", type: "programming" },
  { color: 5801697, name: "CUE", type: "programming" },
  { color: 5793266, name: "Cue Sheet", type: "data" },
  { color: 5444162, name: "Curry", type: "programming" },
  { color: 5793266, name: "Redcode", type: "programming" },
  { color: 11874636, name: "Common Workflow Language", type: "programming" },
  { color: 5793266, name: "Cycript", type: "programming" },
  { color: 3457259, name: "Cypher", type: "programming" },
  { color: 12212574, name: "D", type: "programming" },
  { color: 5793266, name: "DTrace", type: "programming" },
  { color: 4356121, name: "Makefile", type: "programming" },
  { color: 5793266, name: "D-ObjDump", type: "data" },
  { color: 5402344, name: "D2", type: "markup" },
  { color: 15836203, name: "COLLADA", type: "data" },
  { color: 9371427, name: "Darcs Patch", type: "data" },
  { color: 46251, name: "Dart", type: "programming" },
  { color: 13882323, name: "Daslang", type: "programming" },
  { color: 1754656, name: "ATS", type: "programming" },
  { color: 14912512, name: "SQLPL", type: "programming" },
  { color: 4162991, name: "Clean", type: "programming" },
  { color: 14912512, name: "SQL", type: "data" },
  { color: 14938481, name: "Pascal", type: "programming" },
  { color: 16772133, name: "Dafny", type: "programming" },
  { color: 14659583, name: "Dhall", type: "programming" },
  { color: 5793266, name: "Diff", type: "data" },
  { color: 5793266, name: "dircolors", type: "data" },
  { color: 13412192, name: "Dogescript", type: "programming" },
  { color: 10703407, name: "IDL", type: "programming" },
  { color: 4485733, name: "DM", type: "programming" },
  { color: 2463422, name: "Graphviz (DOT)", type: "data" },
  { color: 13084984, name: "Mirah", type: "programming" },
  { color: 16510614, name: "DenizenScript", type: "programming" },
  { color: 14092113, name: "Debian Package Control File", type: "data" },
  { color: 12808768, name: "Faust", type: "programming" },
  { color: 5793266, name: "Microsoft Developer Studio Project", type: "data" },
  { color: 14930, name: "DataWeave", type: "programming" },
  { color: 7102830, name: "Dylan", type: "programming" },
  { color: 5793266, name: "MiniZinc Data", type: "data" },
  { color: 13422133, name: "E", type: "programming" },
  { color: 5073271, name: "Eiffel", type: "programming" },
  { color: 16742667, name: "Euphoria", type: "programming" },
  { color: 5793266, name: "Formatted", type: "data" },
  { color: 5793266, name: "EBNF", type: "data" },
  { color: 9517408, name: "eC", type: "programming" },
  { color: 9048679, name: "ECL", type: "programming" },
  { color: 7612476, name: "Prolog", type: "programming" },
  { color: 11083344, name: "EJS", type: "markup" },
  { color: 5793266, name: "Edje Data Collection", type: "data" },
  { color: 917472, name: "Edge", type: "markup" },
  { color: 3254271, name: "EdgeQL", type: "programming" },
  { color: 5793266, name: "edn", type: "data" },
  { color: 12608987, name: "Emacs Lisp", type: "programming" },
  { color: 15694344, name: "OCaml", type: "programming" },
  { color: 6337996, name: "Elm", type: "programming" },
  { color: 5618517, name: "Elvish", type: "programming" },
  { color: 16774387, name: "EmberScript", type: "programming" },
  { color: 5793266, name: "E-mail", type: "data" },
  { color: 15062361, name: "Dotenv", type: "data" },
  { color: 14297372, name: "PostScript", type: "markup" },
  { color: 10978889, name: "EQ", type: "programming" },
  { color: 7228030, name: "Elixir", type: "programming" },
  { color: 5063089, name: "Fortran", type: "programming" },
  { color: 16169216, name: "Filebench WML", type: "programming" },
  { color: 6514502, name: "Factor", type: "programming" },
  { color: 1320252, name: "Fantom", type: "programming" },
  { color: 8101300, name: "Fancy", type: "programming" },
  { color: 15542346, name: "FlatBuffers", type: "data" },
  { color: 128, icon: "lua", name: "Lua", type: "programming" },
  { color: 5793266, name: "OpenType Feature File", type: "data" },
  { color: 5972067, name: "Gherkin", type: "programming" },
  { color: 3105583, name: "FIRRTL", type: "programming" },
  { color: 14404096, name: "Lex", type: "programming" },
  { color: 16768443, name: "FIGlet Font", type: "data" },
  { color: 13912645, name: "Flix", type: "programming" },
  { color: 8965375, name: "FLUX", type: "programming" },
  { color: 16774103, name: "Fennel", type: "programming" },
  { color: 5670565, name: "GLSL", type: "programming" },
  { color: 13857575, name: "FPP", type: "programming" },
  { color: 51966, name: "Frege", type: "programming" },
  { color: 5793266, name: "Text", type: "prose" },
  { color: 12076540, name: "F#", type: "programming" },
  { color: 5793266, name: "RenderScript", type: "programming" },
  { color: 5713456, name: "F*", type: "programming" },
  { color: 16763955, name: "Fluent", type: "programming" },
  { color: 20658, name: "FreeMarker", type: "programming" },
  { color: 14440045, name: "Standard ML", type: "programming" },
  { color: 6226463, name: "Futhark", type: "programming" },
  { color: 204, name: "GAP", type: "programming" },
  { color: 10339327, name: "ANTLR", type: "programming" },
  { color: 16762726, name: "GAML", type: "programming" },
  { color: 3495280, name: "GDScript", type: "programming" },
  { color: 5793266, name: "GDB", type: "programming" },
  { color: 3495280, name: "Godot Resource", type: "data" },
  { color: 4689087, name: "GDShader", type: "programming" },
  { color: 12376, name: "GEDCOM", type: "data" },
  { color: 16711680, name: "Grammatical Framework", type: "programming" },
  { color: 0, name: "Ignore List", type: "data" },
  { color: 16756723, name: "Gleam", type: "programming" },
  { color: 12692607, name: "Glyph", type: "programming" },
  { color: 5793266, name: "OpenStep Property List", type: "data" },
  { color: 16738560, name: "Gemini", type: "prose" },
  { color: 7451671, name: "Game Maker Language", type: "programming" },
  { color: 5793266, name: "Graph Modeling Language", type: "data" },
  { color: 16030242, name: "GAMS", type: "programming" },
  { color: 5793266, name: "GN", type: "data" },
  { color: 2255959, name: "Gno", type: "programming" },
  { color: 15772144, name: "Gnuplot", type: "programming" },
  { color: 44504, icon: "go", name: "Go", type: "programming" },
  { color: 44504, name: "Go Template", type: "markup" },
  { color: 8934954, name: "Golo", type: "programming" },
  { color: 14745752, name: "GraphQL", type: "data" },
  { color: 6381451, name: "Grace", type: "programming" },
  { color: 143418, name: "Gradle", type: "data" },
  { color: 4364472, name: "Groovy", type: "programming" },
  { color: 16483677, name: "Genie", type: "programming" },
  { color: 8557439, name: "Gosu", type: "programming" },
  { color: 8382233, name: "GtkRC", type: "data" },
  { color: 4427519, name: "Objective-C", type: "programming" },
  { color: 10318884, name: "Hare", type: "programming" },
  { color: 8882055, name: "Hack", type: "programming" },
  { color: 15524521, name: "Haml", type: "markup" },
  { color: 16225054, name: "Handlebars", type: "markup" },
  { color: 942307, name: "Harbour", type: "programming" },
  { color: 16773039, name: "HolyC", type: "programming" },
  { color: 8671162, name: "HCL", type: "programming" },
  { color: 3828704, name: "ImHex Pattern Language", type: "programming" },
  { color: 5192271, name: "HIP", type: "programming" },
  { color: 5793266, name: "Lean", type: "programming" },
  { color: 10483950, name: "HOCON", type: "data" },
  { color: 45425, name: "hoon", type: "programming" },
  { color: 4144959, name: "SQF", type: "programming" },
  { color: 14475776, name: "HiveQL", type: "programming" },
  { color: 23708, name: "HTTP", type: "data" },
  { color: 16712328, name: "Hurl", type: "programming" },
  { color: 14645504, name: "Haxe", type: "programming" },
  { color: 16156434, name: "HXML", type: "data" },
  { color: 7835826, name: "Hy", type: "programming" },
  { color: 5793266, name: "SWIG", type: "programming" },
  { color: 2241416, name: "Modula-3", type: "programming" },
  { color: 5793266, name: "Inform 7", type: "programming" },
  { color: 15488588, name: "iCalendar", type: "data" },
  { color: 16290, name: "Slice", type: "programming" },
  { color: 11730944, name: "Idris", type: "programming" },
  { color: 10070783, name: "ImageJ Macro", type: "programming" },
  { color: 10415615, name: "J", type: "programming" },
  { color: 491923, name: "Ioke", type: "programming" },
  { color: 5319636, name: "IL Assembly", type: "programming" },
  { color: 10275964, name: "LilyPond", type: "programming" },
  { color: 1494726, name: "Imba", type: "programming" },
  { color: 5793266, name: "NASL", type: "programming" },
  { color: 14398084, name: "Pawn", type: "programming" },
  { color: 7056485, name: "POV-Ray SDL", type: "programming" },
  { color: 16162333, name: "SourcePawn", type: "programming" },
  { color: 5793266, name: "Ink", type: "programming" },
  { color: 11081869, name: "Io", type: "programming" },
  { color: 8663417, name: "Jolie", type: "programming" },
  { color: 204, name: "IGOR Pro", type: "programming" },
  { color: 14310155, name: "Jupyter Notebook", type: "markup" },
  { color: 5793266, name: "IRC log", type: "data" },
  { color: 2509721, name: "Inno Setup", type: "programming" },
  { color: 2975921, name: "ISPC", type: "programming" },
  { color: 16497942, name: "PlantUML", type: "data" },
  { color: 13645312, name: "Jasmin", type: "programming" },
  { color: 16712451, name: "JASS", type: "programming" },
  { color: 16714842, name: "Objective-J", type: "programming" },
  { color: 10824226, name: "Jinja", type: "markup" },
  { color: 16546093, name: "Jac", type: "programming" },
  { color: 11035732, name: "Pug", type: "markup" },
  { color: 11242315, name: "Jai", type: "programming" },
  { color: 558757, name: "Janet", type: "programming" },
  { color: 11563545, icon: "java", name: "Java", type: "programming" },
  { color: 14224905, name: "JCL", type: "programming" },
  { color: 10645690, name: "Julia", type: "programming" },
  { color: 13051214, name: "jq", type: "programming" },
  { color: 4248702, name: "JSONiq", type: "programming" },
  { color: 8776237, name: "OpenAPI Specification v2", type: "data" },
  { color: 8776237, name: "OpenAPI Specification v3", type: "data" },
  { color: 2522297, name: "JSON5", type: "data" },
  { color: 804764, name: "JSONLD", type: "data" },
  { color: 25789, name: "Jsonnet", type: "programming" },
  { color: 3689812, name: "Just", type: "programming" },
  { color: 8043199, name: "KCL", type: "programming" },
  { color: 4298181, name: "KFramework", type: "programming" },
  { color: 7307330, name: "KakouneScript", type: "programming" },
  { color: 16757683, name: "KDL", type: "data" },
  { color: 3099307, name: "KiCad Layout", type: "data" },
  { color: 3099307, name: "KiCad Schematic", type: "data" },
  { color: 9770289, name: "Genshi", type: "programming" },
  { color: 5793266, name: "Kit", type: "markup" },
  { color: 2183526, name: "Koka", type: "programming" },
  { color: 12725568, name: "Scala", type: "programming" },
  { color: 2638602, name: "KRL", type: "programming" },
  { color: 4304368, name: "KerboScript", type: "programming" },
  { color: 5793266, name: "Kickstart", type: "data" },
  { color: 7813943, name: "Kaitai Struct", type: "programming" },
  { color: 11107327, icon: "kotlin", name: "Kotlin", type: "programming" },
  { color: 1943264, name: "kvlang", type: "markup" },
  { color: 6317999, name: "PicoLisp", type: "programming" },
  { color: 2919559, name: "Langium", type: "programming" },
  { color: 2719929, name: "Lark", type: "data" },
  { color: 10066329, name: "Lasso", type: "programming" },
  { color: 15902018, name: "Latte", type: "markup" },
  { color: 5793266, name: "Linker Script", type: "programming" },
  { color: 12910530, name: "Leo", type: "programming" },
  { color: 1914461, name: "Less", type: "markup" },
  { color: 4993059, name: "LFE", type: "programming" },
  { color: 2710426, name: "Logtalk", type: "programming" },
  { color: 947455, name: "LigoLANG", type: "programming" },
  { color: 10027110, name: "Liquidsoap", type: "programming" },
  { color: 6797534, name: "Liquid", type: "markup" },
  { color: 8892119, name: "NewLisp", type: "programming" },
  { color: 809893, name: "LiveCode Script", type: "programming" },
  { color: 540577, icon: "markdown", name: "Markdown", type: "prose" },
  { color: 6630273, name: "LookML", type: "programming" },
  { color: 1594905, name: "LLVM", type: "programming" },
  { color: 16340008, name: "Lobster", type: "programming" },
  { color: 13408512, name: "LOLCODE", type: "programming" },
  { color: 11127849, name: "Answer Set Programming", type: "programming" },
  { color: 8398755, name: "Lambdapi", type: "programming" },
  { color: 5793266, name: "Linear Programming", type: "programming" },
  { color: 5793266, name: "LoomScript", type: "programming" },
  { color: 4036976, name: "LSL", type: "programming" },
  { color: 41727, name: "Luau", type: "programming" },
  { color: 16702982, name: "LabVIEW", type: "programming" },
  { color: 16722731, name: "Mercury", type: "programming" },
  { color: 14772023, name: "MATLAB", type: "programming" },
  { color: 5793266, name: "M", type: "programming" },
  { color: 14221311, name: "Macaulay2", type: "programming" },
  { color: 1547389, name: "M3U", type: "data" },
  { color: 5793266, name: "M4", type: "programming" },
  { color: 8291725, name: "Mako", type: "programming" },
  { color: 4374514, name: "Marko", type: "markup" },
  { color: 16348978, name: "Mask", type: "markup" },
  { color: 12887964, name: "Max", type: "programming" },
  { color: 12133249, name: "MoonBit", type: "programming" },
  { color: 9267015, name: "Monkey C", type: "programming" },
  { color: 5793266, name: "Win32 Message File", type: "data" },
  { color: 14821431, name: "mcfunction", type: "programming" },
  { color: 9087173, name: "B (Formal Method)", type: "programming" },
  { color: 42662, name: "MAXScript", type: "programming" },
  { color: 16764843, name: "GCC Machine Description", type: "programming" },
  { color: 16560940, name: "MDX", type: "markup" },
  { color: 16537431, name: "Wikitext", type: "prose" },
  { color: 16725616, name: "Mermaid", type: "markup" },
  { color: 9377001, name: "Metal", type: "programming" },
  { color: 6970061, name: "MeTTa", type: "programming" },
  { color: 5793266, name: "MiniD", type: "programming" },
  { color: 176198, name: "Mint", type: "programming" },
  { color: 13309726, name: "YAML", type: "data" },
  { color: 6211803, name: "MLIR", type: "programming" },
  { color: 6842107, name: "Objective-C++", type: "programming" },
  { color: 5793266, name: "Module Management System", type: "programming" },
  { color: 14556465, name: "Modelica", type: "programming" },
  { color: 16494651, name: "Motoko", type: "programming" },
  { color: 1058111, name: "Modula-2", type: "programming" },
  { color: 13675, name: "NMODL", type: "programming" },
  { color: 5793266, name: "Linux Kernel Module", type: "data" },
  { color: 16731167, name: "Mojo", type: "programming" },
  { color: 5793266, name: "Monkey", type: "programming" },
  { color: 5793266, name: "Moocode", type: "programming" },
  { color: 16729477, name: "MoonScript", type: "programming" },
  { color: 4854650, name: "Move", type: "programming" },
  { color: 2217865, name: "JetBrains MPS", type: "programming" },
  { color: 340141, name: "Mathematical Programming System", type: "programming" },
  { color: 6465750, name: "MQL4", type: "programming" },
  { color: 4880056, name: "MQL5", type: "programming" },
  { color: 4020163, name: "mIRC Script", type: "programming" },
  { color: 4934230, name: "MiniScript", type: "programming" },
  { color: 10543264, name: "OMNeT++ MSG", type: "programming" },
  { color: 5793266, name: "CartoCSS", type: "programming" },
  { color: 5793266, name: "Wavefront Material", type: "data" },
  { color: 12050932, name: "MTML", type: "markup" },
  { color: 2378083, name: "mupad", type: "programming" },
  { color: 14448101, name: "ZIL", type: "programming" },
  { color: 5793266, name: "Muse", type: "prose" },
  { color: 7490363, name: "Mustache", type: "markup" },
  { color: 5793266, name: "Myghty", type: "programming" },
  { color: 436710, name: "MiniZinc", type: "programming" },
  { color: 4013166, name: "Nemerle", type: "programming" },
  { color: 1911886, name: "Nasal", type: "programming" },
  { color: 9744583, name: "nesC", type: "programming" },
  { color: 2638623, name: "NCL", type: "programming" },
  { color: 14730236, name: "Nickel", type: "programming" },
  { color: 10027008, name: "Nearley", type: "programming" },
  { color: 548988, name: "OMNeT++ NED", type: "programming" },
  { color: 5793266, name: "NEON", type: "data" },
  { color: 3851398, name: "Nextflow", type: "programming" },
  { color: 38457, name: "Nginx", type: "data" },
  { color: 16761344, name: "Nim", type: "programming" },
  { color: 5793266, name: "Ninja", type: "data" },
  { color: 39191, name: "Nit", type: "programming" },
  { color: 8290047, name: "Nix", type: "programming" },
  { color: 4030775, name: "Nunjucks", type: "markup" },
  { color: 5793266, name: "NL", type: "data" },
  { color: 16737141, name: "NetLogo", type: "programming" },
  { color: 3088201, name: "Noir", type: "programming" },
  { color: 5793266, name: "NSIS", type: "programming" },
  { color: 1119522, name: "NWScript", type: "programming" },
  { color: 13229888, name: "Nu", type: "programming" },
  { color: 5150982, name: "Nushell", type: "programming" },
  { color: 8388608, name: "Squirrel", type: "programming" },
  { color: 5793266, name: "Oberon", type: "programming" },
  { color: 5793266, name: "Wavefront Object", type: "data" },
  { color: 5793266, name: "ObjDump", type: "data" },
  { color: 6336510, name: "Odin", type: "programming" },
  { color: 5793266, name: "Object Data Instance Notation", type: "data" },
  { color: 13286399, name: "Omgrofl", type: "programming" },
  { color: 11581310, name: "ooc", type: "programming" },
  { color: 5793266, name: "Opa", type: "programming" },
  { color: 16248288, name: "Opal", type: "programming" },
  { color: 7910229, name: "OverPy", type: "programming" },
  { color: 1710618, name: "Csound", type: "programming" },
  { color: 7842457, name: "Org", type: "prose" },
  { color: 11048547, name: "Altium Designer", type: "data" },
  { color: 13427370, name: "OverpassQL", type: "programming" },
  { color: 5992637, name: "Web Ontology Language", type: "data" },
  { color: 5793266, name: "Ox", type: "programming" },
  { color: 13488355, name: "Oxygene", type: "programming" },
  { color: 16430904, name: "Oz", type: "programming" },
  { color: 7361973, name: "P4", type: "programming" },
  { color: 16230584, name: "Pact", type: "programming" },
  { color: 13369344, name: "Pan", type: "programming" },
  { color: 15976970, name: "Parrot", type: "programming" },
  { color: 5925254, name: "PureBasic", type: "programming" },
  { color: 9375629, name: "PowerBuilder", type: "programming" },
  { color: 5793266, name: "Protocol Buffer Text Format", type: "data" },
  { color: 12288872, name: "Pro*C", type: "programming" },
  { color: 2842242, name: "pkg-config", type: "data" },
  { color: 5793266, name: "Pure Data", type: "data" },
  { color: 852223, name: "PDDL", type: "programming" },
  { color: 38616, name: "Processing", type: "programming" },
  { color: 2313579, name: "PEG.js", type: "programming" },
  { color: 13070171, name: "Pep8", type: "programming" },
  { color: 14212921, name: "Genero per", type: "markup" },
  { color: 3368848, name: "PLpgSQL", type: "programming" },
  { color: 16570334, name: "PigLatin", type: "programming" },
  { color: 21392, name: "Pike", type: "programming" },
  { color: 7050563, name: "Pkl", type: "programming" },
  { color: 5793266, name: "Pickle", type: "data" },
  { color: 14548992, name: "Promela", type: "programming" },
  { color: 5793266, name: "Gettext Catalog", type: "prose" },
  { color: 5793266, name: "Pod", type: "prose" },
  { color: 5793266, name: "Pod 6", type: "prose" },
  { color: 14155892, name: "PogoScript", type: "programming" },
  { color: 11436543, name: "Polar", type: "programming" },
  { color: 5793266, name: "Pony", type: "programming" },
  { color: 16301312, name: "Portugol", type: "programming" },
  { color: 3156845, name: "Puppet", type: "programming" },
  { color: 14224905, name: "REXX", type: "programming" },
  { color: 13864461, name: "Power Query", type: "programming" },
  { color: 13127789, name: "Praat", type: "programming" },
  { color: 5793266, name: "QMake", type: "programming" },
  { color: 799819, name: "Prisma", type: "data" },
  { color: 5793266, name: "Proguard", type: "data" },
  { color: 2777719, name: "Java Properties", type: "data" },
  { color: 5793266, name: "Protocol Buffer", type: "data" },
  { color: 74838, name: "PowerShell", type: "programming" },
  { color: 6684876, name: "Papyrus", type: "programming" },
  { color: 1909293, name: "PureScript", type: "programming" },
  { color: 16703323, name: "Cython", type: "programming" },
  { color: 16589, name: "q", type: "programming" },
  { color: 11170047, name: "OpenQASM", type: "programming" },
  { color: 4498716, name: "QML", type: "programming" },
  { color: 9918327, name: "QuakeC", type: "programming" },
  { color: 1314630, name: "CodeQL", type: "programming" },
  { color: 1674471, name: "RMarkdown", type: "prose" },
  { color: 10317029, name: "Quint", type: "programming" },
  { color: 16701017, name: "Q#", type: "programming" },
  { color: 47169, name: "Qt Script", type: "programming" },
  { color: 1674471, name: "R", type: "programming" },
  { color: 16767667, name: "Rez", type: "programming" },
  { color: 3508827, name: "Rebol", type: "programming" },
  { color: 7854587, name: "RAML", type: "markup" },
  { color: 2922490, name: "RAScript", type: "programming" },
  { color: 5793266, name: "Raw token data", type: "data" },
  { color: 5793266, name: "REALbasic", type: "programming" },
  { color: 7345430, name: "RDoc", type: "prose" },
  { color: 16734279, name: "Reason", type: "programming" },
  { color: 16056320, name: "Red", type: "programming" },
  { color: 16007990, name: "Redscript", type: "programming" },
  { color: 5428735, name: "Windows Registry Entries", type: "data" },
  { color: 39424, name: "Regular Expression", type: "data" },
  { color: 8229273, name: "Open Policy Agent", type: "programming" },
  { color: 15552593, name: "ReScript", type: "programming" },
  { color: 49333, name: "RobotFramework", type: "programming" },
  { color: 1315860, name: "reStructuredText", type: "prose" },
  { color: 13369480, name: "Rouge", type: "programming" },
  { color: 16492091, name: "Rhai", type: "programming" },
  { color: 2970827, name: "Ring", type: "programming" },
  { color: 10952265, name: "Riot", type: "markup" },
  { color: 3955882, name: "Racket", type: "programming" },
  { color: 10310144, name: "Ragel", type: "programming" },
  { color: 6707790, name: "RUNOFF", type: "markup" },
  { color: 1674471, name: "Sweave", type: "prose" },
  { color: 8141045, name: "Roc", type: "programming" },
  { color: 10890240, name: "RON", type: "data" },
  { color: 2874913, name: "RPGLE", type: "programming" },
  { color: 16744319, name: "Ren'Py", type: "programming" },
  { color: 804247, name: "SPARQL", type: "data" },
  { color: 14591364, icon: "rust", name: "Rust", type: "programming" },
  { color: 16775840, name: "Rascal", type: "programming" },
  { color: 14563649, name: "RouterOS Script", type: "programming" },
  { color: 5793266, name: "Rich Text Format", type: "markup" },
  { color: 5793266, name: "Sage", type: "programming" },
  { color: 2465237, name: "Sail", type: "programming" },
  { color: 11749686, name: "SAS", type: "programming" },
  { color: 10828656, name: "Sass", type: "markup" },
  { color: 4602123, name: "SuperCollider", type: "programming" },
  { color: 15060293, name: "OpenSCAD", type: "programming" },
  { color: 12392474, name: "Scaml", type: "markup" },
  { color: 13242145, name: "Scilab", type: "programming" },
  { color: 16631552, name: "Scenic", type: "programming" },
  { color: 1985260, name: "Scheme", type: "programming" },
  { color: 9348684, name: "Tree-sitter Query", type: "programming" },
  { color: 1710618, name: "Csound Score", type: "programming" },
  { color: 12997516, name: "SCSS", type: "markup" },
  { color: 6412176, name: "Vespa Schema Definition", type: "data" },
  { color: 6601072, name: "sed", type: "programming" },
  { color: 358826, name: "Self", type: "programming" },
  { color: 5793266, name: "Spline Font Database", type: "data" },
  { color: 5793266, name: "ShellSession", type: "programming" },
  { color: 2239543, name: "ShaderLab", type: "programming" },
  { color: 1183508, name: "Shen", type: "programming" },
  { color: 5793266, name: "Sieve", type: "programming" },
  { color: 5148035, name: "SIP", type: "programming" },
  { color: 5817390, name: "Quartus Simulation IP", type: "data" },
  { color: 32511, name: "Slash", type: "programming" },
  { color: 2080457, name: "Slang", type: "programming" },
  { color: 2829099, name: "Slim", type: "markup" },
  { color: 2324980, name: "Slint", type: "markup" },
  { color: 5793266, name: "Microsoft Visual Studio Solution", type: "data" },
  { color: 5749933, name: "Salt", type: "programming" },
  { color: 5793266, name: "Smali", type: "programming" },
  { color: 12862774, name: "Smithy", type: "programming" },
  { color: 5793266, name: "SMT", type: "programming" },
  { color: 1425939, name: "Jest Snapshot", type: "data" },
  { color: 1679179, name: "Vim Snippet", type: "markup" },
  { color: 11167558, name: "Solidity", type: "programming" },
  { color: 889999, name: "Closure Templates", type: "markup" },
  { color: 5793266, name: "RPM Spec", type: "data" },
  { color: 8364711, name: "Propeller Spin", type: "programming" },
  { color: 14912512, name: "TSQL", type: "programming" },
  { color: 3443252, name: "SRecode Template", type: "markup" },
  { color: 10354945, name: "SubRip Text", type: "data" },
  { color: 3132575, name: "SugarSS", type: "markup" },
  { color: 4174671, name: "StringTemplate", type: "markup" },
  { color: 11665693, name: "Stan", type: "programming" },
  { color: 5793266, name: "STAR", type: "data" },
  { color: 3619678, name: "STL", type: "data" },
  { color: 16737095, name: "Stylus", type: "markup" },
  { color: 16711840, name: "SurrealQL", type: "programming" },
  { color: 14344642, name: "SystemVerilog", type: "programming" },
  { color: 16727552, name: "Svelte", type: "markup" },
  { color: 16750848, name: "SVG", type: "data" },
  { color: 6266528, name: "mdsvex", type: "markup" },
  { color: 16764057, name: "Survex data", type: "data" },
  { color: 62860, name: "Sway", type: "programming" },
  { color: 15749432, icon: "swift", name: "Swift", type: "programming" },
  { color: 76, name: "Terra", type: "programming" },
  { color: 13571115, name: "Turing", type: "programming" },
  { color: 4765183, name: "Tact", type: "programming" },
  { color: 3355443, name: "Talon", type: "programming" },
  { color: 5793266, name: "Tape", type: "programming" },
  { color: 5793266, name: "SELinux Policy", type: "data" },
  { color: 5793266, name: "Tea", type: "markup" },
  { color: 6738141, name: "templ", type: "markup" },
  { color: 5793266, name: "Texinfo", type: "prose" },
  { color: 13127789, name: "TextGrid", type: "data" },
  { color: 16770988, name: "Textile", type: "prose" },
  { color: 13705511, name: "Thrift", type: "programming" },
  { color: 16711168, name: "Isabelle", type: "programming" },
  { color: 45500, name: "Teal", type: "programming" },
  { color: 5793266, name: "Type Language", type: "data" },
  { color: 4915321, name: "TLA", type: "programming" },
  { color: 12845091, name: "TL-Verilog", type: "programming" },
  { color: 15780115, name: "TMDL", type: "data" },
  { color: 16245823, name: "World of Warcraft Addon Data", type: "data" },
  { color: 12765691, name: "Toit", type: "programming" },
  { color: 3187189, name: "Tolk", type: "programming" },
  { color: 10240545, name: "TOML", type: "data" },
  { color: 15777856, name: "Smarty", type: "programming" },
  { color: 4863589, name: "TypeSpec", type: "programming" },
  { color: 5793266, name: "TSPLIB data", type: "data" },
  { color: 2323270, name: "TSV", type: "data" },
  { color: 5793266, name: "Turtle", type: "data" },
  { color: 12701734, name: "Twig", type: "markup" },
  { color: 96440, name: "TXL", type: "programming" },
  { color: 8388608, name: "Adblock Filter List", type: "data" },
  { color: 1679179, name: "Vim Help File", type: "prose" },
  { color: 2334125, name: "Typst", type: "programming" },
  { color: 47316, name: "ucode", type: "programming" },
  { color: 10832973, name: "UnrealScript", type: "programming" },
  { color: 10040268, name: "Uno", type: "programming" },
  { color: 3583421, name: "Untyped Plutus Core", type: "programming" },
  { color: 13421806, name: "UrWeb", type: "programming" },
  { color: 11712504, name: "Verilog", type: "programming" },
  { color: 5212100, name: "V", type: "programming" },
  { color: 10841570, name: "Vala", type: "programming" },
  { color: 9723319, name: "Visual Basic .NET", type: "programming" },
  { color: 1679179, name: "Vim script", type: "programming" },
  { color: 1432796, name: "VBScript", type: "programming" },
  { color: 15607367, name: "vCard", type: "data" },
  { color: 1346216, name: "VCL", type: "programming" },
  { color: 15884325, name: "Valve Data Format", type: "data" },
  { color: 5345016, name: "Verse", type: "programming" },
  { color: 11383499, name: "VHDL", type: "programming" },
  { color: 2039583, name: "Volt", type: "programming" },
  { color: 5274879, name: "Velocity Template Language", type: "markup" },
  { color: 16711808, name: "Vento", type: "markup" },
  { color: 5793266, name: "WebVTT", type: "data" },
  { color: 4307075, name: "Vue", type: "markup" },
  { color: 10439922, name: "Vyper", type: "programming" },
  { color: 122, name: "CWeb", type: "programming" },
  { color: 267067, name: "WebAssembly", type: "programming" },
  { color: 4387316, name: "WDL", type: "programming" },
  { color: 5793266, name: "WebIDL", type: "programming" },
  { color: 1728154, name: "WGSL", type: "programming" },
  { color: 14009239, name: "Whiley", type: "programming" },
  { color: 7701201, name: "wisp", type: "programming" },
  { color: 6443239, name: "WebAssembly Interface Type", type: "data" },
  { color: 10630968, name: "Wollok", type: "programming" },
  { color: 3684408, name: "Wren", type: "programming" },
  { color: 16711680, name: "Witcher Script", type: "programming" },
  { color: 5793266, name: "RPC", type: "programming" },
  { color: 11193952, name: "DirectX 3D File", type: "data" },
  { color: 5793266, name: "Logos", type: "programming" },
  { color: 4942831, name: "X10", type: "programming" },
  { color: 10082823, name: "XC", type: "programming" },
  { color: 8502593, name: "Xojo", type: "programming" },
  { color: 5793266, name: "XProc", type: "programming" },
  { color: 5386983, name: "XQuery", type: "programming" },
  { color: 5793266, name: "XS", type: "programming" },
  { color: 2645743, name: "Xonsh", type: "programming" },
  { color: 15437035, name: "XSLT", type: "programming" },
  { color: 5793266, name: "XPages", type: "data" },
  { color: 2368861, name: "Xtend", type: "programming" },
  { color: 878174, name: "ZAP", type: "programming" },
  { color: 16716049, name: "MiniYAML", type: "data" },
  { color: 5793266, name: "YANG", type: "data" },
  { color: 2228224, name: "YARA", type: "programming" },
  { color: 3320720, name: "YASnippet", type: "markup" },
  { color: 7948594, name: "Yul", type: "programming" },
  { color: 10826122, name: "SpiceDB Schema", type: "data" },
  { color: 1150878, name: "Zephir", type: "programming" },
  { color: 15503708, name: "Zig", type: "programming" },
  { color: 14055185, name: "Zimpl", type: "programming" },
  { color: 16740608, name: "Zmodel", type: "data" },
  { color: 48337, name: "ZenScript", type: "programming" },
  { color: 4679474, name: "Option List", type: "data" },
  { color: 16766265, name: "Browserslist", type: "data" },
  { color: 16010535, name: "Git Revision List", type: "data" },
  { color: 16010535, name: "Git Attributes", type: "data" },
  { color: 16010535, name: "Git Commit", type: "data" },
  { color: 13553611, name: "ShellCheck Config", type: "data" },
  { color: 14640868, name: "TextMate Properties", type: "data" },
  { color: 5793266, name: "XCompose", type: "data" },
  { color: 5793266, name: "Redirect Rules", type: "data" },
  { color: 5793266, name: "Soong", type: "data" },
  { color: 11081086, name: "Ant Build System", type: "data" },
  { color: 11982820, name: "BIRD2", type: "data" },
  { color: 5793266, name: "CODEOWNERS", type: "data" },
  { color: 15390636, name: "crontab", type: "data" },
  { color: 16765763, name: "Pip Requirements", type: "data" },
  { color: 8995358, name: "Dune", type: "programming" },
  { color: 2814207, name: "Earthly", type: "programming" },
  { color: 5793266, name: "X Font Directory Index", type: "data" },
  { color: 16752640, name: "Cloud Firestore Security Rules", type: "data" },
  { color: 7345430, name: "Gemfile.lock", type: "data" },
  { color: 44504, name: "Go Module", type: "data" },
  { color: 44504, name: "Go Checksums", type: "data" },
  { color: 44504, name: "Go Workspace", type: "data" },
  { color: 3180680, name: "Hosts File", type: "data" },
  { color: 422842, name: "Record Jar", type: "data" },
  { color: 8921651, name: "Quake", type: "programming" },
  { color: 11563545, name: "JAR Manifest", type: "data" },
  { color: 30720, name: "Meson", type: "programming" },
  { color: 3878755, name: "Procfile", type: "programming" },
  { color: 5793266, name: "Robots Exclusion Rules", type: "data" },
  { color: 6612653, name: "Singularity", type: "programming" },
  { color: 5845355, name: "Tor Config", type: "data" },
  { color: 2269305, name: "Xmake", type: "programming" }
];
var EXTENSIONS = {
  "1": 0,
  "2": 0,
  "3": 0,
  "4": 0,
  "5": 0,
  "6": 0,
  "7": 0,
  "8": 0,
  "9": 0,
  "1in": 0,
  "1m": 0,
  "1x": 0,
  "2da": 1,
  "3in": 0,
  "3m": 0,
  "3p": 0,
  "3pm": 0,
  "3qt": 0,
  "3x": 0,
  "4dform": 2,
  "4dm": 3,
  "4dproject": 2,
  "4gl": 4,
  "4th": 5,
  "6pl": 6,
  "6pm": 6,
  "8xp": 7,
  "8xp.txt": 7,
  "_coffee": 8,
  "_js": 9,
  "_ls": 10,
  "a51": 11,
  "abap": 12,
  "abnf": 13,
  "action": 14,
  "ada": 15,
  "adb": 15,
  "adml": 16,
  "admx": 16,
  "ado": 17,
  "adoc": 18,
  "adp": 19,
  "ads": 15,
  "afm": 20,
  "agc": 11,
  "agda": 21,
  "ah1": 22,
  "ah2": 22,
  "ahk": 22,
  "ahkl": 22,
  "aidl": 23,
  "aj": 24,
  "ak": 25,
  "al": [26, 27],
  "aleo": 28,
  "alg": 29,
  "als": 30,
  "ampl": 31,
  "angelscript": 32,
  "anim": 33,
  "ant": 16,
  "antlers.html": 34,
  "antlers.php": 34,
  "antlers.xml": 34,
  "apacheconf": 35,
  "apex": 36,
  "apib": 37,
  "apl": 38,
  "app": 39,
  "app.src": 39,
  "applescript": 40,
  "arc": 41,
  "arpa": 42,
  "arr": 43,
  "as": [44, 32],
  "asax": 45,
  "asc": [46, 47, 18],
  "asciidoc": 18,
  "ascx": 45,
  "asd": 48,
  "asddls": 49,
  "ash": [50, 46],
  "ashx": 45,
  "asl": 51,
  "asm": 11,
  "asmx": 45,
  "asn": 52,
  "asn1": 52,
  "asp": 53,
  "aspx": 45,
  "asset": 33,
  "astro": 54,
  "asy": [55, 56],
  "au3": 57,
  "aug": 58,
  "auk": 59,
  "aux": 60,
  "avdl": 61,
  "avsc": 2,
  "aw": 62,
  "awk": 59,
  "axaml": 16,
  "axd": 45,
  "axi": 63,
  "axi.erb": 64,
  "axml": 16,
  "axs": 63,
  "axs.erb": 64,
  "b": [65, 66, 67],
  "bal": 68,
  "baml": 69,
  "bas": [70, 71, 72, 73, 74, 75],
  "bash": 76,
  "bat": 77,
  "bats": 76,
  "bb": [78, 79, 80],
  "bbappend": 78,
  "bbclass": 78,
  "bbcode": 81,
  "bbx": 60,
  "bdf": 82,
  "bdy": 83,
  "be": 84,
  "befunge": 85,
  "bf": [86, 87, 85, 66],
  "bi": [75, 72],
  "bib": 60,
  "bibtex": 60,
  "bicep": 88,
  "bicepparam": 88,
  "bison": 89,
  "blade": 90,
  "blade.php": 90,
  "blp": 91,
  "bmx": 92,
  "bones": 9,
  "boo": 93,
  "boot": 80,
  "bpl": 94,
  "bqn": 95,
  "brd": [96, 97],
  "bro": 98,
  "brs": 99,
  "bru": 100,
  "bs": [101, 102, 103],
  "bsl": 104,
  "bst": [105, 106],
  "bsv": 101,
  "builder": 107,
  "builds": 16,
  "bzl": 108,
  "c": 109,
  "c++": 110,
  "c++-objdump": 111,
  "c++objdump": 111,
  "c-objdump": 112,
  "c3": 113,
  "cabal": 114,
  "caddyfile": 115,
  "cairo": 116,
  "cake": [117, 8],
  "capnp": 118,
  "carbon": 119,
  "cats": 109,
  "cbl": 120,
  "cbx": 60,
  "cc": 110,
  "ccp": 120,
  "ccproj": 16,
  "ccxml": 16,
  "cdc": 121,
  "cdf": 122,
  "cds": 123,
  "ceylon": 124,
  "cfc": 125,
  "cfg": [126, 127],
  "cfm": 125,
  "cfml": 125,
  "cgi": [128, 76, 27],
  "cginc": 129,
  "ch": [130, 131],
  "chem": 0,
  "chpl": 132,
  "chs": 133,
  "cil": 134,
  "circom": 135,
  "cirru": 136,
  "cj": 137,
  "cjs": 9,
  "cjsx": 8,
  "ck": 138,
  "cl": [109, 139, 48],
  "cl2": 80,
  "clar": 140,
  "click": 141,
  "clixml": 16,
  "clj": 80,
  "cljc": 80,
  "cljs": 80,
  "cljs.hl": 80,
  "cljscm": 80,
  "cljx": 80,
  "clp": 142,
  "cls": [36, 143, 144, 73, 74, 60],
  "clue": 145,
  "clw": 146,
  "cmake": 147,
  "cmake.in": 147,
  "cmd": 77,
  "cmp": 148,
  "cnc": 149,
  "cnf": 127,
  "cob": 120,
  "cobol": 120,
  "cocci": 150,
  "code-snippets": 2,
  "code-workspace": 2,
  "coffee": 8,
  "coffee.erb": 8,
  "coffee.md": 8,
  "com": 151,
  "command": 76,
  "conll": 152,
  "conllu": 152,
  "container": 127,
  "containerfile": 153,
  "cook": 154,
  "coq": 155,
  "cp": [156, 110],
  "cpp": 110,
  "cpp-objdump": 111,
  "cppm": 110,
  "cppobjdump": 111,
  "cproject": 16,
  "cps": 156,
  "cpy": 120,
  "cql": 157,
  "cr": 158,
  "crc32": 159,
  "creole": 160,
  "cs": [117, 161],
  "cs.pp": 117,
  "csc": 162,
  "cscfg": 16,
  "csd": 163,
  "csdef": 16,
  "csh": 76,
  "cshtml": 164,
  "csl": [165, 16],
  "cson": 166,
  "csproj": 16,
  "css": 167,
  "csv": 168,
  "csx": 117,
  "ct": 16,
  "ctl": 74,
  "ctp": 62,
  "cts": 169,
  "cu": 170,
  "cue": [171, 172],
  "cuh": 170,
  "curry": 173,
  "cw": 174,
  "cwl": 175,
  "cxx": 110,
  "cxx-objdump": 111,
  "cy": 176,
  "cylc": 127,
  "cyp": 177,
  "cypher": 177,
  "d": [178, 179, 180],
  "d-objdump": 181,
  "d2": 182,
  "dae": 183,
  "darcspatch": 184,
  "dart": 185,
  "das": 186,
  "dats": 187,
  "db2": 188,
  "dcl": 189,
  "ddl": [190, 83],
  "decls": 79,
  "depproj": 16,
  "desktop": 127,
  "desktop.in": 127,
  "dfm": 191,
  "dfy": 192,
  "dhall": 193,
  "di": 178,
  "diff": 194,
  "dircolors": 195,
  "dita": 16,
  "ditamap": 16,
  "ditaval": 16,
  "djs": 196,
  "dll.config": 16,
  "dlm": 197,
  "dm": 198,
  "do": 17,
  "dockerfile": 153,
  "dof": 127,
  "doh": 17,
  "dot": 199,
  "dotsettings": 16,
  "dpatch": 184,
  "dpr": 191,
  "druby": 200,
  "dsc": [201, 202],
  "dsl": 51,
  "dsp": [203, 204],
  "dsr": 74,
  "dtx": 60,
  "duby": 200,
  "dwl": 205,
  "dyalog": 38,
  "dyl": 206,
  "dylan": 206,
  "dzn": 207,
  "e": [208, 209, 210],
  "eam.fs": 211,
  "eb": 128,
  "ebnf": 212,
  "ebuild": 76,
  "ec": 213,
  "ecl": [214, 215],
  "eclass": 76,
  "eclxml": 214,
  "ecr": 164,
  "ect": 216,
  "edc": 217,
  "edge": 218,
  "edgeql": 219,
  "editorconfig": 127,
  "edn": 220,
  "eh": 213,
  "ejs": 216,
  "ejs.t": 216,
  "el": 221,
  "eliom": 222,
  "eliomi": 222,
  "elm": 223,
  "elv": 224,
  "em": 225,
  "emacs": 221,
  "emacs.desktop": 221,
  "emberscript": 225,
  "eml": 226,
  "env": 227,
  "epj": 9,
  "eps": 228,
  "epsi": 228,
  "eq": 229,
  "erb": 164,
  "erb.deface": 164,
  "erl": 39,
  "es": [9, 39],
  "es6": 9,
  "escript": 39,
  "esdl": 219,
  "ex": [230, 210],
  "exs": 230,
  "eye": 107,
  "f": [231, 232, 5],
  "f03": 231,
  "f08": 231,
  "f77": 231,
  "f90": 231,
  "f95": 231,
  "factor": 233,
  "fan": 234,
  "fancypack": 235,
  "fbs": 236,
  "fcgi": [128, 62, 107, 237, 76, 27],
  "fea": 238,
  "feature": 239,
  "filters": 16,
  "fir": 240,
  "fish": 76,
  "flex": 241,
  "flf": 242,
  "flix": 243,
  "flux": 244,
  "fnc": 83,
  "fnl": 245,
  "for": [211, 231, 5],
  "forth": 5,
  "fp": 246,
  "fpp": [247, 231],
  "fppi": 247,
  "fr": [248, 249, 5],
  "frag": [9, 246],
  "frg": 246,
  "frm": [127, 73, 74],
  "frt": 5,
  "fs": [250, 251, 246, 5],
  "fsh": 246,
  "fshader": 246,
  "fsi": 250,
  "fsproj": 16,
  "fst": 252,
  "fsti": 252,
  "fsx": 250,
  "fth": 5,
  "ftl": [253, 254],
  "ftlh": 254,
  "fun": 255,
  "fut": 256,
  "fx": [244, 129],
  "fxh": 129,
  "fxml": 16,
  "fy": 235,
  "g": [149, 257],
  "g4": 258,
  "gaml": 259,
  "gap": 257,
  "gawk": 59,
  "gbl": 148,
  "gbo": 148,
  "gbp": 148,
  "gbr": 148,
  "gbs": 148,
  "gco": 149,
  "gcode": 149,
  "gd": [260, 257],
  "gdb": 261,
  "gdbinit": 261,
  "gdnlib": 262,
  "gdns": 262,
  "gdshader": 263,
  "gdshaderinc": 263,
  "ged": 264,
  "gemspec": 107,
  "geo": 246,
  "geojson": 2,
  "geom": 246,
  "gf": 265,
  "gi": 257,
  "gitconfig": 127,
  "gitignore": 266,
  "gjs": 9,
  "gko": 148,
  "glade": 16,
  "gleam": 267,
  "glf": 268,
  "glsl": 246,
  "glslf": 246,
  "glslv": 246,
  "gltf": 2,
  "glyphs": 269,
  "gmi": 270,
  "gml": [271, 272, 16, 148],
  "gms": 273,
  "gmx": 16,
  "gn": 274,
  "gni": 274,
  "gno": 275,
  "gnu": 276,
  "gnuplot": 276,
  "go": 277,
  "god": 107,
  "gohtml": 278,
  "golo": 279,
  "gotmpl": 278,
  "gp": 276,
  "gpb": 148,
  "gpt": 148,
  "gpx": 16,
  "gql": 280,
  "grace": 281,
  "gradle": 282,
  "gradle.kts": 282,
  "graphql": 280,
  "graphqls": 280,
  "groovy": 283,
  "grt": 283,
  "grxml": 16,
  "gs": [284, 285, 9, 246],
  "gsc": 162,
  "gsh": 162,
  "gshader": 246,
  "gsp": 283,
  "gst": [16, 285],
  "gsx": 285,
  "gtkrc": 286,
  "gtl": 148,
  "gto": 148,
  "gtp": 148,
  "gtpl": 283,
  "gts": [169, 148],
  "gv": 199,
  "gvy": 283,
  "gyp": 128,
  "gypi": 128,
  "h": [109, 110, 287],
  "h++": 110,
  "h.in": 109,
  "ha": 288,
  "hack": 289,
  "haml": 290,
  "haml.deface": 290,
  "handlebars": 291,
  "har": 2,
  "hats": 187,
  "hb": 292,
  "hbs": 291,
  "hc": 293,
  "hcl": 294,
  "heex": 164,
  "hexpat": 295,
  "hh": [110, 289],
  "hhi": 289,
  "hic": 80,
  "hip": 296,
  "hlean": 297,
  "hlsl": 129,
  "hlsli": 129,
  "hocon": 298,
  "hoon": 299,
  "hpp": 110,
  "hqf": 300,
  "hql": 301,
  "hrl": 39,
  "hs": 133,
  "hs-boot": 133,
  "hsc": 133,
  "hta": 164,
  "htm": 164,
  "html": 164,
  "html.eex": 164,
  "html.hl": 164,
  "html.tmpl": 278,
  "http": 302,
  "hujson": 2,
  "hurl": 303,
  "hx": 304,
  "hxml": 305,
  "hxsl": 304,
  "hxx": 110,
  "hy": 306,
  "hzp": 16,
  "i": [307, 11],
  "i3": 308,
  "i7x": 309,
  "ical": 310,
  "ice": [311, 2],
  "iced": 8,
  "icl": 189,
  "icls": 16,
  "ics": 310,
  "idc": 109,
  "idr": 312,
  "ig": 308,
  "ihlp": 17,
  "ijm": 313,
  "ijs": 314,
  "ik": 315,
  "il": 316,
  "ily": 317,
  "imba": 318,
  "iml": 16,
  "inc": [62, 110, 164, 190, 11, 191, 78, 319, 320, 321, 322],
  "ini": 127,
  "ink": 323,
  "inl": 110,
  "ino": 110,
  "ins": 60,
  "intr": 206,
  "io": 324,
  "iol": 325,
  "ipf": 326,
  "ipp": 110,
  "ipynb": 327,
  "irclog": 328,
  "isl": 329,
  "ispc": 330,
  "iss": 329,
  "iuml": 331,
  "ivy": 16,
  "ixx": 110,
  "j": [332, 333, 334],
  "j2": 335,
  "jac": 336,
  "jade": 337,
  "jai": 338,
  "jake": 9,
  "janet": 339,
  "jav": 340,
  "java": 340,
  "javascript": 9,
  "jbuilder": 107,
  "jcl": 341,
  "jelly": 16,
  "jflex": 241,
  "jinja": 335,
  "jinja2": 335,
  "jison": 89,
  "jisonlex": 241,
  "jl": 342,
  "jq": [343, 344],
  "js": 9,
  "js.erb": 9,
  "jsb": 9,
  "jscad": 9,
  "jsfl": 9,
  "jsh": 340,
  "jslib": 9,
  "jsm": 9,
  "json": [2, 345, 346],
  "json-tmlanguage": 2,
  "json.example": 2,
  "json5": 347,
  "jsonc": 2,
  "jsonl": 2,
  "jsonld": 348,
  "jsonnet": 349,
  "jsp": 340,
  "jspre": 9,
  "jsproj": 16,
  "jss": 9,
  "jst": 216,
  "jsx": 9,
  "jte": 340,
  "just": 350,
  "k": [351, 352],
  "kak": 353,
  "kdl": 354,
  "kicad_mod": 355,
  "kicad_pcb": 355,
  "kicad_sch": 356,
  "kicad_sym": 356,
  "kicad_wks": 355,
  "kid": 357,
  "kit": 358,
  "kk": 359,
  "kml": 16,
  "kojo": 360,
  "kql": 165,
  "krl": 361,
  "ks": [362, 363],
  "ksh": 76,
  "ksy": 364,
  "kt": 365,
  "ktm": 365,
  "kts": 365,
  "kv": 366,
  "l": [241, 367, 48, 0],
  "lagda": 21,
  "langium": 368,
  "lark": 369,
  "las": 370,
  "lasso": 370,
  "lasso8": 370,
  "lasso9": 370,
  "latte": 371,
  "launch": 16,
  "lbx": 60,
  "ld": 372,
  "lds": 372,
  "lean": 297,
  "leex": 164,
  "lektorproject": 127,
  "leo": 373,
  "less": 374,
  "lex": 241,
  "lfe": 375,
  "lgt": 376,
  "lhs": 133,
  "libsonnet": 349,
  "lid": 206,
  "lidr": 312,
  "ligo": 377,
  "linq": 117,
  "liq": 378,
  "liquid": 379,
  "lisp": [48, 380],
  "litcoffee": 8,
  "livecodescript": 381,
  "livemd": 382,
  "lkml": 383,
  "ll": 384,
  "lmi": 128,
  "lobster": 385,
  "logtalk": 376,
  "lol": 386,
  "lookml": 383,
  "lp": [387, 388, 389],
  "lpr": 191,
  "ls": [10, 390],
  "lsl": 391,
  "lslp": 391,
  "lsp": [48, 380],
  "ltx": 60,
  "lua": 237,
  "luau": 392,
  "lvclass": 393,
  "lvlib": 393,
  "lvproj": 393,
  "ly": 317,
  "m": [287, 394, 395, 67, 396, 5, 122],
  "m2": 397,
  "m3": 308,
  "m3u": 398,
  "m3u8": 398,
  "m4": 399,
  "ma": 122,
  "mak": 180,
  "make": 180,
  "makefile": 180,
  "mako": 400,
  "man": 0,
  "mao": 400,
  "markdown": 382,
  "marko": 401,
  "mask": [402, 33],
  "mat": 33,
  "mata": 17,
  "matah": 17,
  "mathematica": 122,
  "matlab": 395,
  "mawk": 59,
  "maxhelp": 403,
  "maxpat": 403,
  "maxproj": 403,
  "mbox": 226,
  "mbt": 404,
  "mc": [405, 406, 399],
  "mcfunction": 407,
  "mch": 408,
  "mcmeta": 2,
  "mcr": 409,
  "md": [382, 410],
  "md2": 159,
  "md4": 159,
  "md5": 159,
  "mdoc": 0,
  "mdown": 382,
  "mdpolicy": 16,
  "mdwn": 382,
  "mdx": 411,
  "me": 0,
  "mediawiki": 412,
  "mermaid": 413,
  "meta": 33,
  "meta4": 16,
  "metal": 414,
  "metta": 415,
  "mg": 308,
  "minid": 416,
  "mint": 417,
  "mir": 418,
  "mirah": 200,
  "mjml": 16,
  "mjs": 9,
  "mk": 180,
  "mkd": 382,
  "mkdn": 382,
  "mkdown": 382,
  "mkfile": 180,
  "mkii": 60,
  "mkiv": 60,
  "mkvi": 60,
  "ml": [222, 255],
  "ml4": 222,
  "mli": 222,
  "mligo": 377,
  "mlir": 419,
  "mll": 222,
  "mly": 222,
  "mm": [420, 16],
  "mmd": 413,
  "mmk": 421,
  "mms": 421,
  "mo": [422, 423],
  "mod": [424, 425, 426, 16, 31],
  "mojo": [427, 16],
  "monkey": 428,
  "monkey2": 428,
  "moo": [429, 394],
  "moon": 430,
  "mount": 127,
  "move": 431,
  "mpl": 432,
  "mps": [432, 433],
  "mq4": 434,
  "mq5": 435,
  "mqh": [434, 435],
  "mrc": 436,
  "ms": [409, 437, 11, 0],
  "msd": 432,
  "msg": [438, 14],
  "mspec": 107,
  "mss": 439,
  "mt": 122,
  "mtl": 440,
  "mtml": 441,
  "mts": 169,
  "mu": 442,
  "mud": 443,
  "muf": 5,
  "mumps": 396,
  "muse": 444,
  "mustache": 445,
  "mxml": 16,
  "mxt": 403,
  "mysql": 190,
  "myt": 446,
  "mzn": 447,
  "n": [448, 0],
  "nanorc": 127,
  "nas": [449, 11],
  "nasl": 319,
  "nasm": 11,
  "natvis": 16,
  "nawk": 59,
  "nb": [249, 122],
  "nbp": 122,
  "nc": 450,
  "ncl": [451, 452, 16, 249, 148],
  "ndproj": 16,
  "ne": 453,
  "nearley": 453,
  "ned": 454,
  "neon": 455,
  "network": 127,
  "nf": 456,
  "nginx": 457,
  "nginxconf": 457,
  "ni": 309,
  "nim": 458,
  "nim.cfg": 458,
  "nimble": 458,
  "nimrod": 458,
  "nims": 458,
  "ninja": 459,
  "nit": 460,
  "nix": 461,
  "njk": 462,
  "njs": 9,
  "nl": [380, 463],
  "nlogo": 464,
  "no": 249,
  "nomad": 294,
  "nproj": 16,
  "nqp": 6,
  "nr": [465, 0],
  "nse": 237,
  "nsh": 466,
  "nsi": 466,
  "nss": 467,
  "nu": [468, 469],
  "numpy": 128,
  "numpyw": 128,
  "numsc": 128,
  "nuspec": 16,
  "nut": 470,
  "ny": 48,
  "ob2": 471,
  "obj": 472,
  "objdump": 473,
  "odd": 16,
  "odin": [474, 475],
  "ol": 325,
  "omgrofl": 476,
  "ooc": 477,
  "opa": 478,
  "opal": 479,
  "opencl": 109,
  "opy": 480,
  "orc": 481,
  "org": 482,
  "os": 104,
  "osm": 16,
  "outjob": 483,
  "overpassql": 484,
  "owl": 485,
  "ox": 486,
  "oxh": 486,
  "oxo": 486,
  "oxygene": 487,
  "oz": 488,
  "p": [144, 276],
  "p4": 489,
  "p6": 6,
  "p6l": 6,
  "p6m": 6,
  "p8": 237,
  "pac": 9,
  "pacscript": 76,
  "pact": 490,
  "pan": 491,
  "parrot": 492,
  "pas": 191,
  "pascal": 191,
  "pasm": 492,
  "pat": 403,
  "patch": 194,
  "pb": 493,
  "pbi": 493,
  "pbt": [494, 495],
  "pbtxt": 495,
  "pc": [496, 497],
  "pc.in": 497,
  "pcbdoc": 483,
  "pck": 83,
  "pcss": 167,
  "pd": 498,
  "pd_lua": 237,
  "pddl": 499,
  "pde": 500,
  "peggy": 501,
  "pegjs": 501,
  "pep": 502,
  "per": 503,
  "perl": 27,
  "pfa": 228,
  "pgsql": 504,
  "ph": 27,
  "php": [62, 289],
  "php3": 62,
  "php4": 62,
  "php5": 62,
  "phps": 62,
  "phpt": 62,
  "phtml": 164,
  "pic": 0,
  "pig": 505,
  "pike": 506,
  "pir": 492,
  "pkb": 83,
  "pkgproj": 16,
  "pkl": [507, 508],
  "pks": 83,
  "pl": [27, 215, 6],
  "pl6": 6,
  "plantuml": 331,
  "plb": 83,
  "plist": [16, 269],
  "plot": 276,
  "pls": 83,
  "plsql": 83,
  "plt": [276, 215],
  "pluginspec": [107, 16],
  "plx": 27,
  "pm": [109, 27, 6],
  "pm6": 6,
  "pml": 509,
  "pmod": 506,
  "po": 510,
  "pod": [511, 512],
  "pod6": 512,
  "podsl": 48,
  "podspec": 107,
  "pogo": 513,
  "polar": 514,
  "pony": 515,
  "por": 516,
  "postcss": 167,
  "pot": 510,
  "pov": 321,
  "pp": [517, 191],
  "pprx": 518,
  "pq": 519,
  "praat": 520,
  "prawn": 107,
  "prc": [190, 83],
  "prefab": 33,
  "prefs": 127,
  "prg": 131,
  "pri": 521,
  "prisma": 522,
  "prjpcb": 483,
  "pro": [197, 521, 523, 127, 215],
  "proj": 16,
  "prolog": 215,
  "properties": [524, 127],
  "props": 16,
  "proto": 525,
  "prw": 131,
  "ps": 228,
  "ps1": 526,
  "ps1xml": 16,
  "psc": 527,
  "psc1": 16,
  "psd1": 526,
  "psgi": 27,
  "psm1": 526,
  "pt": 16,
  "pub": 47,
  "pubxml": 16,
  "pug": 337,
  "puml": 331,
  "purs": 528,
  "pwn": 320,
  "pxd": 529,
  "pxi": 529,
  "py": 128,
  "py3": 128,
  "pyde": 128,
  "pyi": 128,
  "pyp": 128,
  "pyt": 128,
  "pytb": 128,
  "pyw": 128,
  "pyx": 529,
  "q": [301, 530],
  "qasm": 531,
  "qbs": 532,
  "qc": 533,
  "qhelp": 16,
  "ql": 534,
  "qll": 534,
  "qmd": 535,
  "qml": 532,
  "qnt": 536,
  "qs": [537, 538],
  "r": [539, 540, 541],
  "r2": 541,
  "r3": 541,
  "rabl": 107,
  "rake": 107,
  "raku": 6,
  "rakumod": 6,
  "raml": 542,
  "rascript": 543,
  "raw": 544,
  "razor": 164,
  "rb": 107,
  "rbbas": 545,
  "rbfrm": 545,
  "rbi": 107,
  "rbmnu": 545,
  "rbres": 545,
  "rbs": 107,
  "rbtbar": 545,
  "rbuild": 107,
  "rbuistate": 545,
  "rbw": 107,
  "rbx": 107,
  "rbxmx": 16,
  "rbxs": 237,
  "rchit": 246,
  "rd": 539,
  "rdf": 16,
  "rdoc": 546,
  "re": [547, 110],
  "reb": 541,
  "rebol": 541,
  "red": 548,
  "reds": [549, 548],
  "reek": 418,
  "reg": 550,
  "regex": 551,
  "regexp": 551,
  "rego": 552,
  "rei": 547,
  "religo": 377,
  "res": [553, 16],
  "resi": 553,
  "resource": 554,
  "rest": 555,
  "rest.txt": 555,
  "resx": 16,
  "rex": 518,
  "rexx": 518,
  "rg": 556,
  "rhai": 557,
  "rhistory": 539,
  "rhtml": 164,
  "ring": 558,
  "riot": 559,
  "rkt": 560,
  "rktd": 560,
  "rktl": 560,
  "rl": 561,
  "rmd": 535,
  "rmiss": 246,
  "rnh": 562,
  "rno": [0, 562],
  "rnw": 563,
  "robot": 554,
  "roc": 564,
  "rockspec": 237,
  "roff": 0,
  "ron": 565,
  "ronn": 382,
  "rpgle": 566,
  "rpy": [567, 128],
  "rq": 568,
  "rs": [569, 251, 16],
  "rs.in": 569,
  "rsc": [570, 571],
  "rsh": 251,
  "rss": 16,
  "rst": 555,
  "rst.txt": 555,
  "rsx": 539,
  "rtf": 572,
  "ru": 107,
  "ruby": 107,
  "rviz": 418,
  "s": 11,
  "sage": 573,
  "sagews": 573,
  "sail": 574,
  "sarif": 2,
  "sas": 575,
  "sass": 576,
  "sats": 187,
  "sbatch": 76,
  "sbt": 360,
  "sc": [577, 360],
  "scad": 578,
  "scala": 360,
  "scaml": 579,
  "scd": [382, 577],
  "sce": 580,
  "scenic": 581,
  "sch": [97, 16, 582, 356],
  "schdoc": 483,
  "sci": 580,
  "scm": [582, 583],
  "sco": 584,
  "scpt": 40,
  "scrbl": 560,
  "scss": 585,
  "scxml": 16,
  "sd": 586,
  "sdc": 19,
  "sed": 587,
  "self": 588,
  "service": 127,
  "sexp": 48,
  "sfd": 589,
  "sfproj": 16,
  "sfv": 159,
  "sh": 76,
  "sh-session": 590,
  "sh.in": 76,
  "sha1": 159,
  "sha2": 159,
  "sha224": 159,
  "sha256": 159,
  "sha256sum": 159,
  "sha3": 159,
  "sha384": 159,
  "sha512": 159,
  "shader": [591, 246],
  "shen": 592,
  "shproj": 16,
  "sieve": 593,
  "sig": 255,
  "sip": [594, 595],
  "sj": 334,
  "sjs": 9,
  "sl": 596,
  "slang": 597,
  "sld": 582,
  "slim": 598,
  "slint": 599,
  "sln": 600,
  "slnlaunch": 2,
  "slnx": 16,
  "sls": [601, 582],
  "slurm": 76,
  "sma": 320,
  "smali": 602,
  "smithy": 603,
  "smk": 128,
  "sml": 255,
  "smt": 604,
  "smt2": 604,
  "snakefile": 128,
  "snap": 605,
  "snip": 606,
  "snippet": 606,
  "snippets": 606,
  "socket": 127,
  "sol": [607, 148],
  "soy": 608,
  "sp": 322,
  "sparql": 568,
  "spc": 83,
  "spec": [609, 128, 107],
  "spin": 610,
  "sps": 582,
  "sqf": 300,
  "sql": [190, 188, 611, 504, 83],
  "sqlrpgle": 566,
  "sra": 494,
  "srdf": 16,
  "srt": [612, 613],
  "sru": 494,
  "srv": 14,
  "srw": 494,
  "ss": 582,
  "ssjs": 9,
  "sss": 614,
  "st": [161, 615],
  "stan": 616,
  "star": [617, 108],
  "sthlp": 17,
  "stl": 618,
  "ston": 161,
  "story": 239,
  "storyboard": 16,
  "sttheme": 16,
  "sty": 60,
  "styl": 619,
  "sublime-build": 2,
  "sublime-color-scheme": 2,
  "sublime-commands": 2,
  "sublime-completions": 2,
  "sublime-keymap": 2,
  "sublime-macro": 2,
  "sublime-menu": 2,
  "sublime-mousemap": 2,
  "sublime-project": 2,
  "sublime-settings": 2,
  "sublime-snippet": 16,
  "sublime-syntax": 418,
  "sublime-theme": 2,
  "sublime-workspace": 2,
  "sublime_metrics": 2,
  "sublime_session": 2,
  "surql": 620,
  "sv": 621,
  "svelte": 622,
  "svg": 623,
  "svh": 621,
  "svx": [624, 625],
  "sw": [626, 16],
  "swg": 307,
  "swift": 627,
  "swig": 307,
  "syntax": 418,
  "t": [628, 629, 27, 6],
  "tab": 190,
  "tac": 128,
  "tact": [630, 2],
  "tag": 340,
  "talon": 631,
  "tape": 632,
  "target": 127,
  "targets": 16,
  "tcc": 110,
  "tcl": 19,
  "tcl.in": 19,
  "tcsh": 76,
  "te": 633,
  "tea": 634,
  "templ": 635,
  "tesc": 246,
  "tese": 246,
  "tex": 60,
  "texi": 636,
  "texinfo": 636,
  "textgrid": 637,
  "textile": 638,
  "textproto": 495,
  "tf": 294,
  "tfstate": 2,
  "tfstate.backup": 2,
  "tftpl": 294,
  "tfvars": 294,
  "thor": 107,
  "thrift": 639,
  "thy": 640,
  "timer": 127,
  "tl": [641, 642],
  "tla": 643,
  "tlv": 644,
  "tm": 19,
  "tmac": 0,
  "tmcommand": 16,
  "tmdl": 645,
  "tml": 16,
  "tmlanguage": 16,
  "tmpl": 278,
  "tmpreferences": 16,
  "tmsnippet": 16,
  "tmtheme": 16,
  "tmux": 76,
  "toc": [646, 60],
  "tofu": 294,
  "toit": 647,
  "tolk": 648,
  "toml": 649,
  "toml.example": 649,
  "tool": 76,
  "topojson": 2,
  "tpb": 83,
  "tpl": [650, 278],
  "tpp": 110,
  "tps": 83,
  "tres": 262,
  "trg": 83,
  "trigger": [76, 36],
  "ts": [169, 16],
  "tscn": 262,
  "tsconfig.json": 2,
  "tsp": [651, 652],
  "tst": [257, 580],
  "tsv": 653,
  "tsx": [169, 16],
  "ttl": 654,
  "tu": 629,
  "twig": 655,
  "txi": 636,
  "txl": 656,
  "txt": [249, 657, 658],
  "txtpb": 495,
  "txx": 110,
  "typ": [659, 16],
  "uc": [660, 661],
  "udf": 190,
  "udo": 481,
  "ui": 16,
  "unity": 33,
  "uno": 662,
  "upc": 109,
  "uplc": 663,
  "ur": 664,
  "urdf": 16,
  "url": 127,
  "urs": 664,
  "ux": 16,
  "v": [665, 155, 666],
  "vala": 667,
  "vapi": 667,
  "vark": 285,
  "vb": 668,
  "vba": [73, 669],
  "vbhtml": 668,
  "vbproj": 16,
  "vbs": 670,
  "vcf": [671, 653],
  "vcl": 672,
  "vcxproj": 16,
  "vdf": 673,
  "veo": 665,
  "verse": 674,
  "vert": 246,
  "vh": 621,
  "vhd": 675,
  "vhdl": 675,
  "vhf": 675,
  "vhi": 675,
  "vho": 675,
  "vhost": [35, 457],
  "vhs": 675,
  "vht": 675,
  "vhw": 675,
  "vim": 669,
  "vimrc": 669,
  "viw": 190,
  "vmb": 669,
  "vmf": 673,
  "volt": 676,
  "vrx": 246,
  "vs": 246,
  "vsh": 246,
  "vshader": 246,
  "vsixmanifest": 16,
  "vssettings": 16,
  "vstemplate": 16,
  "vtl": 677,
  "vto": 678,
  "vtt": 679,
  "vue": 680,
  "vw": 83,
  "vxml": 16,
  "vy": 681,
  "w": [682, 144],
  "wast": 683,
  "wat": 683,
  "watchr": 107,
  "wdl": 684,
  "webapp": 2,
  "webidl": 685,
  "webmanifest": 2,
  "weechatlog": 328,
  "wgsl": 686,
  "whiley": 687,
  "wiki": 412,
  "wikitext": 412,
  "wisp": 688,
  "wit": 689,
  "wixproj": 16,
  "wl": 122,
  "wlk": 690,
  "wls": 122,
  "wlt": 122,
  "wlua": 237,
  "workbook": 382,
  "workflow": [16, 294],
  "wren": 691,
  "ws": 692,
  "wsdl": 16,
  "wsf": 16,
  "wsgi": 128,
  "wxi": 16,
  "wxl": 16,
  "wxs": 16,
  "x": [693, 694, 372, 695],
  "x10": 696,
  "x3d": 16,
  "x68": 11,
  "xacro": 16,
  "xaml": 16,
  "xbm": 109,
  "xc": 697,
  "xdc": 19,
  "xht": 164,
  "xhtml": 164,
  "xi": 695,
  "xib": 16,
  "xlf": 16,
  "xliff": 16,
  "xm": 695,
  "xmi": 16,
  "xml": 16,
  "xml.dist": 16,
  "xmp": 16,
  "xojo_code": 698,
  "xojo_menu": 698,
  "xojo_report": 698,
  "xojo_script": 698,
  "xojo_toolbar": 698,
  "xojo_window": 698,
  "xpl": 699,
  "xpm": 109,
  "xproc": 699,
  "xproj": 16,
  "xpy": 128,
  "xq": 700,
  "xql": 700,
  "xqm": 700,
  "xquery": 700,
  "xqy": 700,
  "xrl": 39,
  "xs": 701,
  "xsd": 16,
  "xsh": 702,
  "xsjs": 9,
  "xsjslib": 9,
  "xsl": 703,
  "xslt": 703,
  "xsp-config": 704,
  "xsp.metadata": 704,
  "xspec": 16,
  "xtend": 705,
  "xul": 16,
  "xzap": 706,
  "y": 89,
  "yacc": 89,
  "yaml": [707, 345, 346, 418],
  "yaml-tmlanguage": 418,
  "yaml.sed": 418,
  "yang": 708,
  "yap": 215,
  "yar": 709,
  "yara": 709,
  "yasnippet": 710,
  "yml": [418, 707, 345, 346],
  "yml.mysql": 418,
  "yrl": 39,
  "yul": 711,
  "yy": [2, 89],
  "yyp": 2,
  "z3": 604,
  "zap": 706,
  "zcml": 16,
  "zed": 712,
  "zeek": 98,
  "zep": 713,
  "zig": 714,
  "zig.zon": 714,
  "zil": 443,
  "zimpl": 715,
  "zmodel": 716,
  "zmpl": 715,
  "zone": 42,
  "zpl": 715,
  "zs": 717,
  "zsh": 76,
  "zsh-theme": 76
};
var FILENAMES = {
  ".abbrev_defs": 221,
  ".ackrc": 718,
  ".agignore": 266,
  ".all-contributorsrc": 2,
  ".arcconfig": 2,
  ".atomignore": 266,
  ".auto-changelog": 2,
  ".babelignore": 266,
  ".babelrc": 2,
  ".bash_aliases": 76,
  ".bash_functions": 76,
  ".bash_history": 76,
  ".bash_logout": 76,
  ".bash_profile": 76,
  ".bashrc": 76,
  ".browserslistrc": 719,
  ".buckconfig": 127,
  ".bzrignore": 266,
  ".c8rc": 2,
  ".ckignore": 266,
  ".clang-format": 418,
  ".clang-tidy": 418,
  ".clangd": 418,
  ".classpath": 16,
  ".coffeelintignore": 266,
  ".coveragerc": 127,
  ".cproject": 16,
  ".cshrc": 76,
  ".curlrc": 127,
  ".cvsignore": 266,
  ".devcontainer.json": 2,
  ".dir_colors": 195,
  ".dircolors": 195,
  ".dockerignore": 266,
  ".easignore": 266,
  ".editorconfig": 127,
  ".eleventyignore": 266,
  ".emacs": 221,
  ".emacs.desktop": 221,
  ".env": 227,
  ".env.ci": 227,
  ".env.dev": 227,
  ".env.development": 227,
  ".env.development.local": 227,
  ".env.example": 227,
  ".env.local": 227,
  ".env.prod": 227,
  ".env.production": 227,
  ".env.sample": 227,
  ".env.staging": 227,
  ".env.template": 227,
  ".env.test": 227,
  ".env.testing": 227,
  ".envrc": 76,
  ".eslint-ignore": 266,
  ".eslintignore": 266,
  ".eslintrc": 2,
  ".eslintrc.json": 2,
  ".exrc": 669,
  ".factor-boot-rc": 233,
  ".factor-rc": 233,
  ".flake8": 127,
  ".flaskenv": 76,
  ".gclient": 128,
  ".gemrc": 418,
  ".git-blame-ignore-revs": 720,
  ".gitattributes": 721,
  ".gitconfig": 127,
  ".gitignore": 266,
  ".gitmessage": 722,
  ".gitmodules": 127,
  ".gitreview": 127,
  ".gn": 274,
  ".gnus": 221,
  ".gvimrc": 669,
  ".htaccess": 35,
  ".htmlhintrc": 2,
  ".ignore": 266,
  ".imgbotconfig": 2,
  ".inputrc": 127,
  ".irbrc": 107,
  ".jscsrc": 2,
  ".jshintrc": 2,
  ".jslintrc": 2,
  ".justfile": 350,
  ".kshrc": 76,
  ".latexmkrc": 27,
  ".login": 76,
  ".luacheckrc": 237,
  ".markdownlintignore": 266,
  ".nanorc": 127,
  ".nodemonignore": 266,
  ".npmignore": 266,
  ".npmrc": 127,
  ".nvimrc": 669,
  ".nycrc": 2,
  ".oxlintrc.json": 2,
  ".php": 62,
  ".php_cs": 62,
  ".php_cs.dist": 62,
  ".prettierignore": 266,
  ".profile": 76,
  ".project": 16,
  ".pryrc": 107,
  ".pylintrc": 127,
  ".rapp.history": 539,
  ".releaserc": 2,
  ".rgignore": 266,
  ".rhistory": 539,
  ".rprofile": 539,
  ".rspec": 718,
  ".scalafix.conf": 298,
  ".scalafmt.conf": 298,
  ".secrets.baseline": 2,
  ".shellcheckrc": 723,
  ".simplecov": 107,
  ".spacemacs": 221,
  ".stylelintignore": 266,
  ".swcrc": 2,
  ".tern-config": 2,
  ".tern-project": 2,
  ".tgitconfig": 127,
  ".tm_properties": 724,
  ".tmux.conf": 76,
  ".vercelignore": 266,
  ".vimrc": 669,
  ".viper": 221,
  ".vscodeignore": 266,
  ".watchmanconfig": 2,
  ".wgetrc": 127,
  ".xcompose": 725,
  ".xinitrc": 76,
  ".xsession": 76,
  ".yardopts": 718,
  ".zlogin": 76,
  ".zlogout": 76,
  ".zprofile": 76,
  ".zshenv": 76,
  ".zshrc": 76,
  "9fs": 76,
  "_curlrc": 127,
  "_dir_colors": 195,
  "_dircolors": 195,
  "_emacs": 221,
  "_helpers.tpl": 278,
  "_redirects": 726,
  "_vimrc": 669,
  "abbrev_defs": 221,
  "ack": 27,
  "ackrc": 718,
  "android.bp": 727,
  "ant.xml": 728,
  "apache2.conf": 35,
  "api-extractor.json": 2,
  "apkbuild": 76,
  "app.config": 16,
  "appraisals": 107,
  "bash_aliases": 76,
  "bash_logout": 76,
  "bash_profile": 76,
  "bashrc": 76,
  "berksfile": 107,
  "bird.conf": 729,
  "brewfile": 107,
  "browserslist": 719,
  "bsdmakefile": 180,
  "buck": 108,
  "build": 108,
  "build.bazel": 108,
  "build.xml": 728,
  "buildfile": 107,
  "buildozer.spec": 127,
  "bun.lock": 2,
  "cabal.config": 114,
  "cabal.project": 114,
  "caddyfile": 115,
  "cakefile": 8,
  "capfile": 107,
  "cargo.lock": 649,
  "cargo.toml.orig": 649,
  "cask": 221,
  "checksums.txt": 159,
  "citation": 249,
  "citation.cff": 418,
  "citations": 249,
  "cksums": 159,
  "click.me": 249,
  "cmakelists.txt": 147,
  "codeowners": 730,
  "commit_editmsg": 722,
  "composer.lock": 2,
  "config.worktree": 127,
  "configure.ac": 399,
  "containerfile": 153,
  "contents.lr": 382,
  "copying": 249,
  "copying.regex": 249,
  "copyright.regex": 249,
  "cpanfile": 27,
  "crontab": 731,
  "cshrc": 76,
  "dangerfile": 107,
  "delete.me": 249,
  "deliverfile": 107,
  "deno.lock": 2,
  "deps": 128,
  "descrip.mmk": 421,
  "descrip.mms": 421,
  "dev-requirements.txt": 732,
  "devcontainer.json": 2,
  "dir_colors": 195,
  "dockerfile": 153,
  "dune-project": 733,
  "earthfile": 734,
  "eask": 221,
  "emakefile": 39,
  "encodings.dir": 735,
  "eqnrc": 0,
  "expr-dist": 539,
  "fakefile": 235,
  "fastfile": 107,
  "file_contexts": 633,
  "firestore.rules": 736,
  "flake.lock": 2,
  "fontlog": 249,
  "fonts.alias": 735,
  "fonts.dir": 735,
  "fonts.scale": 735,
  "fp-lib-table": 355,
  "gemfile": 107,
  "gemfile.lock": 737,
  "genfs_contexts": 633,
  "gitignore-global": 266,
  "gitignore_global": 266,
  "glide.lock": 418,
  "gnumakefile": 180,
  "go.mod": 738,
  "go.sum": 739,
  "go.work": 740,
  "go.work.sum": 739,
  "gopkg.lock": 649,
  "gradlew": 76,
  "gradlew.bat": 77,
  "gtkrc": 286,
  "gtkrc-2.0": 286,
  "guardfile": 107,
  "gvimrc": 669,
  "haproxy.cfg": 126,
  "hosts": 127,
  "hosts.txt": 741,
  "httpd.conf": 35,
  "initial_sids": 633,
  "inputrc": 127,
  "install": 249,
  "install.mysql": 249,
  "installscript.qs": 538,
  "jakefile": 9,
  "jarfile": 107,
  "jenkinsfile": 283,
  "jsconfig.json": 2,
  "justfile": 350,
  "kakrc": 353,
  "kbuild": 180,
  "kcl.mod": 351,
  "kcl.mod.lock": 351,
  "keep.me": 249,
  "kshrc": 76,
  "language-configuration.json": 2,
  "language-subtag-registry.txt": 742,
  "latexmkrc": 27,
  "ld.script": 372,
  "lexer.x": 241,
  "license": 249,
  "license.mysql": 249,
  "login": 76,
  "m3makefile": 743,
  "m3overrides": 743,
  "makefile": 180,
  "makefile.am": 180,
  "makefile.boot": 180,
  "makefile.frag": 180,
  "makefile.in": 180,
  "makefile.inc": 180,
  "makefile.pc": 180,
  "makefile.pl": 27,
  "makefile.sco": 180,
  "makefile.wat": 180,
  "man": 76,
  "manifest.mf": 744,
  "mavenfile": 107,
  "mcmod.info": 2,
  "md5sum.txt": 159,
  "md5sums": 159,
  "meson.build": 745,
  "meson_options.txt": 745,
  "mise.local.lock": 649,
  "mise.lock": 649,
  "mix.lock": 230,
  "mkfile": 180,
  "mmn": 0,
  "mmt": 0,
  "mocha.opts": 718,
  "module.bazel": 108,
  "module.bazel.lock": 2,
  "modulefile": 517,
  "mvnw": 76,
  "mvnw.cmd": 77,
  "nanorc": 127,
  "news": 249,
  "nextflow.config": 456,
  "nginx.conf": 457,
  "nim.cfg": 458,
  "notebook": 327,
  "nuget.config": 16,
  "nukefile": 468,
  "nvimrc": 669,
  "owh": 19,
  "package.mask": 249,
  "package.resolved": 2,
  "package.use.mask": 249,
  "package.use.stable.mask": 249,
  "packages.config": 16,
  "pdm.lock": 649,
  "phakefile": 62,
  "pipfile": 649,
  "pipfile.lock": 2,
  "pixi.lock": 418,
  "pkgbuild": 76,
  "podfile": 107,
  "poetry.lock": 649,
  "pom.xml": 16,
  "port_contexts": 633,
  "procfile": 746,
  "profile": 76,
  "project.ede": 221,
  "project.godot": 262,
  "puppetfile": 107,
  "pylintrc": 127,
  "rakefile": 107,
  "read.me": 249,
  "readme.1st": 249,
  "readme.me": 249,
  "readme.mysql": 249,
  "readme.nss": 249,
  "readme.pc": 249,
  "rebar.config": 39,
  "rebar.config.lock": 39,
  "rebar.lock": 39,
  "requirements-dev.txt": 732,
  "requirements.lock.txt": 732,
  "requirements.txt": 732,
  "rexfile": 27,
  "riemann.config": 80,
  "robots.txt": 747,
  "root": 640,
  "sconscript": 128,
  "sconstruct": 128,
  "security_classes": 633,
  "settings.stylecop": 16,
  "sha1sums": 159,
  "sha256sums": 159,
  "sha256sums.txt": 159,
  "sha512sums": 159,
  "singularity": 748,
  "slakefile": 10,
  "snakefile": 128,
  "snapfile": 107,
  "ssh-config": 127,
  "ssh_config": 127,
  "sshconfig": 127,
  "sshconfig.snip": 127,
  "sshd-config": 127,
  "sshd_config": 127,
  "starfield": 19,
  "steepfile": 107,
  "suite.rc": 127,
  "test.me": 249,
  "thorfile": 107,
  "tiltfile": 108,
  "tmux.conf": 76,
  "toolchain_installscript.qs": 538,
  "torrc": 749,
  "troffrc": 0,
  "troffrc-end": 0,
  "tsconfig.json": 2,
  "tslint.json": 2,
  "use.mask": 249,
  "use.stable.mask": 249,
  "uv.lock": 649,
  "vagrantfile": 107,
  "vimrc": 669,
  "vlcrc": 127,
  "web.config": 16,
  "web.debug.config": 16,
  "web.release.config": 16,
  "workspace": 108,
  "workspace.bazel": 108,
  "workspace.bzlmod": 108,
  "wscript": 128,
  "xcompose": 725,
  "xinitrc": 76,
  "xmake.lua": 750,
  "xsession": 76,
  "yarn.lock": 418,
  "zlogin": 76,
  "zlogout": 76,
  "zprofile": 76,
  "zshenv": 76,
  "zshrc": 76
};
var INTERPRETERS = {
  "M2": 397,
  "MathKernel": 122,
  "Mathematica": 122,
  "MathematicaScript": 122,
  "RouterOS": 571,
  "Rscript": 539,
  "WolframKernel": 122,
  "WolframNB": 122,
  "aidl": 23,
  "apl": 38,
  "aplx": 38,
  "ash": 76,
  "asy": 55,
  "awk": 59,
  "bash": 76,
  "bb": 80,
  "bigloo": 582,
  "boogie": 94,
  "boolector": 604,
  "bun": 169,
  "ccl": 48,
  "chakra": 9,
  "chicken": 582,
  "clingo": 387,
  "clisp": 48,
  "coffee": 8,
  "cperl": 27,
  "crystal": 158,
  "csh": 76,
  "csi": 582,
  "cvc4": 604,
  "cwl-runner": 175,
  "d8": 9,
  "dafny": 192,
  "dart": 185,
  "dash": 76,
  "deno": 169,
  "dtrace": 179,
  "dyalog": 38,
  "ecl": 48,
  "elixir": 230,
  "elvish": 224,
  "escript": 39,
  "eui": 210,
  "euiw": 210,
  "fennel": 245,
  "fish": 76,
  "gawk": 59,
  "gerbv": 148,
  "gerbview": 148,
  "gjs": 9,
  "gn": 274,
  "gnuplot": 276,
  "gojq": 343,
  "gosh": 582,
  "groovy": 283,
  "gsed": 587,
  "guile": 582,
  "hy": 306,
  "instantfpc": 191,
  "io": 324,
  "ioke": 315,
  "janet": 339,
  "jaq": 343,
  "jconsole": 314,
  "jolie": 325,
  "jq": 343,
  "jqjq": 343,
  "jqq": 343,
  "jruby": 107,
  "js": 9,
  "julia": 342,
  "koka": 359,
  "ksh": 76,
  "lisp": 48,
  "lsl": 391,
  "lua": 237,
  "luajit": 237,
  "luau": 392,
  "macruby": 107,
  "make": 180,
  "makeinfo": 636,
  "math": 122,
  "mathsat5": 604,
  "mawk": 59,
  "minised": 587,
  "mksh": 76,
  "mmi": 394,
  "moon": 430,
  "nawk": 59,
  "newlisp": 380,
  "nextflow": 456,
  "node": 9,
  "nodejs": 9,
  "nu": 469,
  "nush": 468,
  "ocaml": 222,
  "ocamlrun": 222,
  "ocamlscript": 222,
  "openrc-run": 76,
  "opensmt": 604,
  "osascript": 40,
  "parrot": 492,
  "pdksh": 76,
  "perl": 27,
  "perl6": 6,
  "php": 62,
  "picolisp": 367,
  "pike": 506,
  "pil": 367,
  "pkl": 507,
  "pwsh": 526,
  "py": 128,
  "pypy": 128,
  "pypy3": 128,
  "python": 128,
  "python2": 128,
  "python3": 128,
  "qjs": 9,
  "qmake": 521,
  "query-json": 343,
  "r6rs": 582,
  "racket": 560,
  "rake": 107,
  "raku": 6,
  "rakudo": 6,
  "rbx": 107,
  "rc": 76,
  "regina": 518,
  "rexx": 518,
  "rhino": 9,
  "ruby": 107,
  "rune": 208,
  "runghc": 133,
  "runhaskell": 133,
  "runhugs": 133,
  "rust-script": 569,
  "sbcl": 48,
  "scala": 360,
  "scenic": 581,
  "scheme": 582,
  "sclang": 577,
  "scsynth": 577,
  "sed": 587,
  "sh": 76,
  "smt-rat": 604,
  "smtinterpol": 604,
  "ssed": 587,
  "stp": 604,
  "swipl": 215,
  "tcc": 109,
  "tclsh": 19,
  "tcsh": 76,
  "tl": 641,
  "ts-node": 169,
  "tsx": 169,
  "ucode": 660,
  "uv": 128,
  "v8": 9,
  "v8-shell": 9,
  "verit": 604,
  "wish": 19,
  "wolfram": 122,
  "wolframscript": 122,
  "yap": 215,
  "yices2": 604,
  "z3": 604,
  "zsh": 76
};
var VENDOR_PATTERNS = [
  "(^|/)cache/",
  "^[Dd]ependencies/",
  "(^|/)dist/",
  "^deps/",
  "(^|/)configure$",
  "(^|/)config\\.guess$",
  "(^|/)config\\.sub$",
  "(^|/)aclocal\\.m4",
  "(^|/)libtool\\.m4",
  "(^|/)ltoptions\\.m4",
  "(^|/)ltsugar\\.m4",
  "(^|/)ltversion\\.m4",
  "(^|/)lt~obsolete\\.m4",
  "(^|/)dotnet-install\\.(ps1|sh)$",
  "(^|/)cpplint\\.py",
  "(^|/)node_modules/",
  "(^|/)\\.yarn/releases/",
  "(^|/)\\.yarn/plugins/",
  "(^|/)\\.yarn/sdks/",
  "(^|/)\\.yarn/versions/",
  "(^|/)\\.yarn/unplugged/",
  "(^|/)_esy$",
  "(^|/)bower_components/",
  "^rebar$",
  "(^|/)erlang\\.mk",
  "(^|/)Godeps/_workspace/",
  "(^|/)testdata/",
  "(^|/)\\.indent\\.pro",
  "(\\.|-)min\\.(js|css)$",
  "([^\\s]*)import\\.(css|less|scss|styl)$",
  "(^|/)bootstrap([^/.]*)(\\..*)?\\.(js|css|less|scss|styl)$",
  "(^|/)custom\\.bootstrap([^\\s]*)(js|css|less|scss|styl)$",
  "(^|/)font-?awesome\\.(css|less|scss|styl)$",
  "(^|/)font-?awesome/.*\\.(css|less|scss|styl)$",
  "(^|/)foundation\\.(css|less|scss|styl)$",
  "(^|/)normalize\\.(css|less|scss|styl)$",
  "(^|/)skeleton\\.(css|less|scss|styl)$",
  "(^|/)[Bb]ourbon/.*\\.(css|less|scss|styl)$",
  "(^|/)animate\\.(css|less|scss|styl)$",
  "(^|/)materialize\\.(css|less|scss|styl|js)$",
  "(^|/)select2/.*\\.(css|scss|js)$",
  "(^|/)bulma\\.(css|sass|scss)$",
  "(3rd|[Tt]hird)[-_]?[Pp]arty/",
  "(^|/)vendors?/",
  "(^|/)[Ee]xtern(als?)?/",
  "(^|/)[Vv]+endor/",
  "^debian/",
  "(^|/)run\\.n$",
  "(^|/)bootstrap-datepicker/",
  "(^|/)jquery([^.]*)\\.js$",
  "(^|/)jquery\\-\\d\\.\\d+(\\.\\d+)?\\.js$",
  "(^|/)jquery\\-ui(\\-\\d\\.\\d+(\\.\\d+)?)?(\\.\\w+)?\\.(js|css)$",
  "(^|/)jquery\\.(ui|effects)\\.([^.]*)\\.(js|css)$",
  "(^|/)jquery\\.fn\\.gantt\\.js",
  "(^|/)jquery\\.fancybox\\.(js|css)",
  "(^|/)fuelux\\.js",
  "(^|/)jquery\\.fileupload(-\\w+)?\\.js$",
  "(^|/)jquery\\.dataTables\\.js",
  "(^|/)bootbox\\.js",
  "(^|/)pdf\\.worker\\.js",
  "(^|/)slick\\.\\w+.js$",
  "(^|/)Leaflet\\.Coordinates-\\d+\\.\\d+\\.\\d+\\.src\\.js$",
  "(^|/)leaflet\\.draw-src\\.js",
  "(^|/)leaflet\\.draw\\.css",
  "(^|/)Control\\.FullScreen\\.css",
  "(^|/)Control\\.FullScreen\\.js",
  "(^|/)leaflet\\.spin\\.js",
  "(^|/)wicket-leaflet\\.js",
  "(^|/)\\.sublime-project",
  "(^|/)\\.sublime-workspace",
  "(^|/)\\.vscode/",
  "(^|/)prototype(.*)\\.js$",
  "(^|/)effects\\.js$",
  "(^|/)controls\\.js$",
  "(^|/)dragdrop\\.js$",
  "(.*?)\\.d\\.ts$",
  "(^|/)mootools([^.]*)\\d+\\.\\d+.\\d+([^.]*)\\.js$",
  "(^|/)dojo\\.js$",
  "(^|/)MochiKit\\.js$",
  "(^|/)yahoo-([^.]*)\\.js$",
  "(^|/)yui([^.]*)\\.js$",
  "(^|/)ckeditor\\.js$",
  "(^|/)tiny_mce([^.]*)\\.js$",
  "(^|/)tiny_mce/(langs|plugins|themes|utils)",
  "(^|/)ace-builds/",
  "(^|/)fontello(.*?)\\.css$",
  "(^|/)MathJax/",
  "(^|/)Chart\\.js$",
  "(^|/)[Cc]ode[Mm]irror/(\\d+\\.\\d+/)?(lib|mode|theme|addon|keymap|demo)",
  "(^|/)shBrush([^.]*)\\.js$",
  "(^|/)shCore\\.js$",
  "(^|/)shLegacy\\.js$",
  "(^|/)angular([^.]*)\\.js$",
  "(^|\\/)d3(\\.v\\d+)?([^.]*)\\.js$",
  "(^|/)react(-[^.]*)?\\.js$",
  "(^|/)flow-typed/.*\\.js$",
  "(^|/)modernizr\\-\\d\\.\\d+(\\.\\d+)?\\.js$",
  "(^|/)modernizr\\.custom\\.\\d+\\.js$",
  "(^|/)knockout-(\\d+\\.){3}(debug\\.)?js$",
  "(^|/)docs?/_?(build|themes?|templates?|static)/",
  "(^|/)admin_media/",
  "(^|/)env/",
  "(^|/)fabfile\\.py$",
  "(^|/)waf$",
  "(^|/)\\.osx$",
  "\\.xctemplate/",
  "\\.imageset/",
  "(^|/)Carthage/",
  "(^|/)Sparkle/",
  "(^|/)Crashlytics\\.framework/",
  "(^|/)Fabric\\.framework/",
  "(^|/)BuddyBuildSDK\\.framework/",
  "(^|/)Realm\\.framework",
  "(^|/)RealmSwift\\.framework",
  "(^|/)\\.gitattributes$",
  "(^|/)\\.gitignore$",
  "(^|/)\\.gitmodules$",
  "(^|/)gradlew$",
  "(^|/)gradlew\\.bat$",
  "(^|/)gradle/wrapper/",
  "(^|/)mvnw$",
  "(^|/)mvnw\\.cmd$",
  "(^|/)\\.mvn/wrapper/",
  "-vsdoc\\.js$",
  "\\.intellisense\\.js$",
  "(^|/)jquery([^.]*)\\.validate(\\.unobtrusive)?\\.js$",
  "(^|/)jquery([^.]*)\\.unobtrusive\\-ajax\\.js$",
  "(^|/)[Mm]icrosoft([Mm]vc)?([Aa]jax|[Vv]alidation)(\\.debug)?\\.js$",
  "(^|/)[Pp]ackages\\/.+\\.\\d+\\/",
  "(^|/)extjs/.*?\\.js$",
  "(^|/)extjs/.*?\\.xml$",
  "(^|/)extjs/.*?\\.txt$",
  "(^|/)extjs/.*?\\.html$",
  "(^|/)extjs/.*?\\.properties$",
  "(^|/)extjs/\\.sencha/",
  "(^|/)extjs/docs/",
  "(^|/)extjs/builds/",
  "(^|/)extjs/cmd/",
  "(^|/)extjs/examples/",
  "(^|/)extjs/locale/",
  "(^|/)extjs/packages/",
  "(^|/)extjs/plugins/",
  "(^|/)extjs/resources/",
  "(^|/)extjs/src/",
  "(^|/)extjs/welcome/",
  "(^|/)html5shiv\\.js$",
  "(^|/)[Tt]ests?/fixtures/",
  "(^|/)[Ss]pecs?/fixtures/",
  "(^|/)cordova([^.]*)\\.js$",
  "(^|/)cordova\\-\\d\\.\\d(\\.\\d)?\\.js$",
  "(^|/)foundation(\\..*)?\\.js$",
  "(^|/)Vagrantfile$",
  "(^|/)\\.[Dd][Ss]_[Ss]tore$",
  "(^|/)inst/extdata/",
  "(^|/)octicons\\.css",
  "(^|/)sprockets-octicons\\.scss",
  "(^|/)activator$",
  "(^|/)activator\\.bat$",
  "(^|/)proguard\\.pro$",
  "(^|/)proguard-rules\\.pro$",
  "(^|/)puphpet/",
  "(^|/)\\.google_apis/",
  "(^|/)Jenkinsfile$",
  "(^|/)\\.gitpod\\.Dockerfile$",
  "(^|/)\\.github/",
  "(^|/)\\.obsidian/",
  "(^|/)\\.teamcity/",
  "(^|/)xvba_modules/"
];
var DOCUMENTATION_PATTERNS = [
  "^[Dd]ocs?/",
  "(^|/)[Dd]ocumentation/",
  "(^|/)[Gg]roovydoc/",
  "(^|/)[Jj]avadoc/",
  "^[Mm]an/",
  "^[Ee]xamples/",
  "^[Dd]emos?/",
  "(^|/)inst/doc/",
  "(^|/)CITATION(\\.cff|(S)?(\\.(bib|md))?)$",
  "(^|/)CHANGE(S|LOG)?(\\.|$)",
  "(^|/)CONTRIBUTING(\\.|$)",
  "(^|/)COPYING(\\.|$)",
  "(^|/)INSTALL(\\.|$)",
  "(^|/)LICEN[CS]E(\\.|$)",
  "(^|/)[Ll]icen[cs]e(\\.|$)",
  "(^|/)README(\\.|$)",
  "(^|/)[Rr]eadme(\\.|$)",
  "^[Ss]amples?/"
];

// src/languages.ts
var UNKNOWN_LANGUAGE = {
  color: 5793266,
  name: "Mixed",
  type: "programming"
};
var VENDOR_REGEXES = VENDOR_PATTERNS.map((pattern) => new RegExp(pattern));
var DOCUMENTATION_REGEXES = DOCUMENTATION_PATTERNS.map((pattern) => new RegExp(pattern));
var GENERATED_REGEXES = [
  /(^|\/)[^/]+\.lock(b|file)?$/i,
  /(^|\/)(package-lock|npm-shrinkwrap|packages\.lock)\.json$/i,
  /(^|\/)pnpm-lock\.ya?ml$/i,
  /(^|\/)go\.(sum|work\.sum)$/,
  /(^|\/)Package\.resolved$/,
  /\.min\.(c|m)?(js|css)$/i,
  /\.(js|css|mjs|cjs)\.map$/i,
  /\.pb\.(go|cc|h|swift)$/,
  /_pb2(_grpc)?\.pyi?$/,
  /\.(g|freezed|gr|mocks)\.dart$/,
  /\.designer\.(cs|vb)$/i,
  /\.generated\.[a-z0-9]+$/i,
  /(^|\/)__generated__\//,
  /(^|\/)__snapshots__\//,
  /\.snap$/,
  /^(target|coverage)\//,
  /(^|\/)(\.next|\.nuxt|\.svelte-kit|\.astro|\.turbo|\.output)\//
];
var TYPE_TIERS = [
  ["programming", "markup"],
  ["data", "prose"]
];
function classifyPath(path) {
  const normalized = normalizePath(path);
  if (VENDOR_REGEXES.some((regex) => regex.test(normalized))) {
    return "vendored";
  }
  if (GENERATED_REGEXES.some((regex) => regex.test(normalized))) {
    return "generated";
  }
  if (DOCUMENTATION_REGEXES.some((regex) => regex.test(normalized))) {
    return "documentation";
  }
  return "source";
}
function languageCandidates(path, shebang) {
  const name = basename(normalizePath(path)).toLowerCase();
  const byFilename = own(FILENAMES, name);
  if (byFilename !== void 0) {
    return [languageAt(byFilename)];
  }
  if (/^(docker|container)file[.-]/.test(name) || /\.(docker|container)file$/.test(name)) {
    return candidatesFor(EXTENSIONS.dockerfile);
  }
  for (const extension of extensionsOf(name)) {
    const claims = own(EXTENSIONS, extension);
    if (claims !== void 0) {
      return candidatesFor(claims);
    }
  }
  const interpreter = shebang ? interpreterFromShebang(shebang) : void 0;
  const byInterpreter = interpreter ? own(INTERPRETERS, interpreter) : void 0;
  return byInterpreter === void 0 ? [] : [languageAt(byInterpreter)];
}
function analyzeLanguages(inputs) {
  if (inputs.length === 0) {
    return void 0;
  }
  const measuredBy = inputs.every((input) => typeof input.changes === "number") ? "lines" : "files";
  const detected = inputs.map((input) => ({
    candidates: languageCandidates(input.path, input.shebang),
    kind: classifyPath(input.path),
    weight: measuredBy === "lines" ? Math.max(1, input.changes ?? 0) : 1
  }));
  const context = /* @__PURE__ */ new Map();
  for (const file of detected) {
    if (file.candidates.length === 1 && file.candidates[0]) {
      const name = file.candidates[0].name;
      context.set(name, (context.get(name) ?? 0) + file.weight);
    }
  }
  const resolved = detected.map((file) => ({
    ...file,
    language: pickWithContext(file.candidates, context)
  }));
  const source = resolved.filter((file) => file.kind === "source");
  const pools = [source, resolved];
  for (const pool of pools) {
    for (const tier of TYPE_TIERS) {
      const counted = pool.filter((file) => file.language && tier.includes(file.language.type));
      if (counted.length > 0) {
        const shares = sharesOf(counted);
        const primary = shares[0]?.language ?? UNKNOWN_LANGUAGE;
        return { measuredBy, primary, shares };
      }
    }
  }
  return { measuredBy, primary: UNKNOWN_LANGUAGE, shares: [] };
}
function interpreterFromShebang(line) {
  const match = line.match(/^#!\s*(\S+)(.*)$/);
  if (!match?.[1]) {
    return void 0;
  }
  let program = basename(match[1]);
  if (program === "env") {
    const args = (match[2] ?? "").trim().split(/\s+/);
    program = args.find((arg) => arg && !arg.startsWith("-") && !arg.includes("=")) ?? "";
  }
  if (!program) {
    return void 0;
  }
  if (own(INTERPRETERS, program) !== void 0) {
    return program;
  }
  const withoutPatch = program.replace(/\.\d+$/, "");
  if (own(INTERPRETERS, withoutPatch) !== void 0) {
    return withoutPatch;
  }
  const withoutVersion = program.replace(/[\d.]+$/, "");
  return own(INTERPRETERS, withoutVersion) !== void 0 ? withoutVersion : void 0;
}
function languageIconUrl(language) {
  return language.icon ? `https://raw.githubusercontent.com/DaisyCatTs/DaisyTracker/master/assets/languages/${language.icon}.png` : void 0;
}
function pickWithContext(candidates, context) {
  if (candidates.length <= 1) {
    return candidates[0];
  }
  let best = candidates[0];
  let bestWeight = 0;
  for (const candidate of candidates) {
    const weight = context.get(candidate.name) ?? 0;
    if (weight > bestWeight) {
      best = candidate;
      bestWeight = weight;
    }
  }
  return best;
}
function sharesOf(files) {
  const totals = /* @__PURE__ */ new Map();
  let sum = 0;
  for (const file of files) {
    if (!file.language) {
      continue;
    }
    const entry = totals.get(file.language.name) ?? { language: file.language, weight: 0 };
    entry.weight += file.weight;
    totals.set(file.language.name, entry);
    sum += file.weight;
  }
  return [...totals.values()].sort(
    (left, right) => right.weight - left.weight || left.language.name.localeCompare(right.language.name)
  ).map((entry) => ({ ...entry, share: sum === 0 ? 0 : entry.weight / sum }));
}
function candidatesFor(claims) {
  if (claims === void 0) {
    return [];
  }
  return (typeof claims === "number" ? [claims] : claims).map(languageAt);
}
function own(record, key) {
  return Object.hasOwn(record, key) ? record[key] : void 0;
}
function languageAt(index) {
  const language = LANGUAGES[index];
  if (!language) {
    throw new Error(`Language data is corrupt: no language at index ${index}.`);
  }
  return language;
}
function extensionsOf(name) {
  const parts = name.split(".");
  const extensions = [];
  for (let index = 1; index < parts.length; index += 1) {
    const extension = parts.slice(index).join(".");
    if (extension) {
      extensions.push(extension);
    }
  }
  return extensions;
}
function normalizePath(path) {
  const arrow = path.lastIndexOf(" -> ");
  return (arrow === -1 ? path : path.slice(arrow + 4)).replace(/\\/g, "/").replace(/^\.\//, "");
}
function basename(path) {
  return path.split("/").pop() || path;
}

// src/log.ts
function info(message2) {
  console.log(message2);
}
function warn(message2) {
  console.warn(`::warning::${escapeCommandData(message2)}`);
}
function mask(value) {
  if (value) {
    console.log(`::add-mask::${escapeCommandData(value)}`);
  }
}
function error(message2) {
  console.error(`::error::${escapeCommandData(message2)}`);
}
function escapeCommandData(value) {
  return value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}

// src/github-api.ts
var DEFAULT_TIMEOUT_MS = 1e4;
var DEFAULT_MAX_ATTEMPTS = 3;
var MAX_RETRY_DELAY_MS = 15e3;
var COMMIT_CONCURRENCY = 6;
var GITHUB_COMPARE_FILE_LIMIT = 300;
var MAX_SHEBANG_LOOKUPS = 5;
var SHEBANG_BYTES = 256;
var GITHUB_TOKEN_EXPRESSION = `$${"{{ github.token }}"}`;
var GitHubApiError = class extends Error {
  constructor(message2, status, rateLimited = false) {
    super(message2);
    this.status = status;
    this.rateLimited = rateLimited;
    this.name = "GitHubApiError";
  }
  status;
  rateLimited;
};
async function fetchPushEnrichment(event, options) {
  const client = new GitHubClient(event.repository.fullName, options);
  const payloadFiles = filesFromCommits(event.commits);
  const notes = [];
  const useApi = Boolean(options.token) || payloadFiles.length === 0;
  let files;
  let capped = false;
  let apiAnswered = false;
  if (useApi && canCompare(event)) {
    try {
      const compareFiles = await client.compare(event.before, event.after);
      files = compareFiles.map(changedFileFromGitHub);
      apiAnswered = true;
      capped = compareFiles.length >= GITHUB_COMPARE_FILE_LIMIT;
      if (capped) {
        notes.push(`GitHub lists at most ${GITHUB_COMPARE_FILE_LIMIT} files per comparison.`);
      }
    } catch (error2) {
      if (options.token) {
        warn(`Could not fetch compare details; trying per-commit details. ${errorMessage(error2)}`);
      }
      noteRateLimit(error2, notes);
    }
  }
  if (!files && useApi && event.commits.length > 0) {
    const commits = event.commits.slice(-options.maxCommits);
    const perCommit = await mapWithConcurrency(commits, COMMIT_CONCURRENCY, async (commit) => {
      try {
        const commitFiles = (await client.commitFiles(commit.id)).map(changedFileFromGitHub);
        apiAnswered = true;
        return commitFiles;
      } catch (error2) {
        noteRateLimit(error2, notes);
        if (options.token) {
          warn(
            `Could not fetch commit ${shortSha2(commit.id)}; using payload data. ${errorMessage(error2)}`
          );
        }
        return filesFromCommits([commit]);
      }
    });
    const merged = mergeCommitFiles(perCommit);
    if (merged.length > 0) {
      files = merged;
      if (event.commits.length > commits.length) {
        notes.push(
          `File details cover the latest ${commits.length} of ${event.commits.length} commits.`
        );
      }
    }
  }
  files ??= payloadFiles;
  const fileDetailsUnavailable = !apiAnswered && files.length === 0 && event.commits.length > 0;
  if (fileDetailsUnavailable) {
    notes.push(
      options.token ? "GitHub did not return changed-file details for this push." : `Changed-file details need a token for private repositories: pass github-token: ${GITHUB_TOKEN_EXPRESSION}.`
    );
  }
  const shebangs = useApi ? await sniffShebangs(client, files, event.after) : {};
  return {
    fileCount: files.length,
    fileCountCapped: capped,
    fileDetailsUnavailable,
    files,
    notes: [...new Set(notes)],
    shebangs,
    stats: statsOf(files)
  };
}
function filesFromCommits(commits) {
  return mergeCommitFiles(
    commits.map((commit) => [
      ...commit.added.map((path) => ({ path, status: "added" })),
      ...commit.modified.map((path) => ({ path, status: "modified" })),
      ...commit.removed.map((path) => ({ path, status: "removed" }))
    ])
  );
}
function mergeCommitFiles(perCommit) {
  const byPath = /* @__PURE__ */ new Map();
  for (const files of perCommit) {
    for (const file of files) {
      const sourcePath = file.status === "renamed" ? file.previousPath ?? file.path : file.path;
      let tracked = byPath.get(sourcePath);
      if (!tracked) {
        tracked = {
          origin: file.status === "added" ? void 0 : sourcePath,
          path: sourcePath,
          removed: false
        };
      }
      byPath.delete(sourcePath);
      const destination = byPath.get(file.path);
      if (destination && destination !== tracked) {
        tracked.additions = addOptional(tracked.additions, destination.additions);
        tracked.deletions = addOptional(tracked.deletions, destination.deletions);
      }
      tracked.path = file.path;
      tracked.additions = addOptional(tracked.additions, file.additions);
      tracked.deletions = addOptional(tracked.deletions, file.deletions);
      if (file.status === "removed") tracked.removed = true;
      if (file.status === "added" && tracked.removed) tracked.removed = false;
      byPath.set(file.path, tracked);
    }
  }
  const result = [];
  for (const tracked of byPath.values()) {
    const counts = { additions: tracked.additions, deletions: tracked.deletions };
    if (tracked.removed) {
      if (tracked.origin !== void 0) {
        result.push({ ...counts, path: tracked.origin, status: "removed" });
      }
    } else if (tracked.origin === void 0) {
      result.push({ ...counts, path: tracked.path, status: "added" });
    } else if (tracked.origin !== tracked.path) {
      result.push({
        ...counts,
        path: tracked.path,
        previousPath: tracked.origin,
        status: "renamed"
      });
    } else {
      result.push({ ...counts, path: tracked.path, status: "modified" });
    }
  }
  return result.sort((left, right) => left.path.localeCompare(right.path));
}
function statsOf(files) {
  if (files.length === 0 || !files.every((file) => typeof file.additions === "number")) {
    return void 0;
  }
  const additions = files.reduce((sum, file) => sum + (file.additions ?? 0), 0);
  const deletions = files.reduce((sum, file) => sum + (file.deletions ?? 0), 0);
  return { additions, deletions, total: additions + deletions };
}
var GitHubClient = class {
  constructor(repository, options) {
    this.repository = repository;
    this.options = options;
    this.fetchImpl = options.fetch ?? globalThis.fetch;
    this.maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.sleep = options.sleep ?? defaultSleep;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }
  repository;
  options;
  fetchImpl;
  maxAttempts;
  sleep;
  timeoutMs;
  async compare(base, head) {
    const response = await this.request(`compare/${base}...${head}`);
    const data = await response.json();
    return data.files ?? [];
  }
  async commitFiles(sha) {
    const response = await this.request(`commits/${sha}`);
    const data = await response.json();
    return data.files ?? [];
  }
  async pullRequest(number) {
    const response = await this.request(`pulls/${number}`);
    return await response.json();
  }
  /** The first 100 changed files of a pull request, with line counts. */
  async pullRequestFiles(number) {
    const response = await this.request(`pulls/${number}/files?per_page=100`);
    return (await response.json()).map(changedFileFromGitHub);
  }
  /** "Build › Run tests": the first failed job and step of a workflow run. */
  async failedStep(runId) {
    const response = await this.request(`actions/runs/${runId}/jobs?filter=latest&per_page=50`);
    const data = await response.json();
    const job = data.jobs?.find((candidate) => candidate.conclusion === "failure");
    if (!job?.name) return void 0;
    const step = job.steps?.find((candidate) => candidate.conclusion === "failure");
    return step?.name ? `${job.name} \u203A ${step.name}` : job.name;
  }
  /** A whole file at a ref, or undefined when it does not exist or is larger than `maxBytes`. */
  async rawFile(path, ref, maxBytes = 1e6) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    try {
      const response = await this.request(
        `contents/${encodedPath}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`,
        "application/vnd.github.raw+json"
      );
      const data = new Uint8Array(await response.arrayBuffer());
      return data.length <= maxBytes ? data : void 0;
    } catch (error2) {
      if (error2 instanceof GitHubApiError && error2.status === 404) {
        return void 0;
      }
      throw error2;
    }
  }
  /** Reads only the first bytes of a file, enough for its `#!` line. */
  async firstLine(path, ref) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const response = await this.request(
      `contents/${encodedPath}?ref=${encodeURIComponent(ref)}`,
      "application/vnd.github.raw+json"
    );
    const reader = response.body?.getReader();
    if (!reader) {
      return void 0;
    }
    const chunks = [];
    let received = 0;
    try {
      while (received < SHEBANG_BYTES) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        received += value.length;
      }
    } finally {
      await reader.cancel().catch(() => void 0);
    }
    const text2 = new TextDecoder().decode(Buffer.concat(chunks).subarray(0, SHEBANG_BYTES));
    const line = text2.split(/\r?\n/, 1)[0] ?? "";
    return line.startsWith("#!") ? line : void 0;
  }
  async request(path, accept = "application/vnd.github+json") {
    const url = `https://api.github.com/repos/${this.repository}/${path}`;
    let lastError;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      let response;
      try {
        response = await fetchWithTimeout(
          this.fetchImpl,
          url,
          { headers: githubHeaders(this.options.token, accept) },
          this.timeoutMs
        );
      } catch (error2) {
        lastError = error2;
        if (attempt < this.maxAttempts) {
          await this.sleep(backoff(attempt));
          continue;
        }
        throw new GitHubApiError(errorMessage(error2));
      }
      if (response.ok) {
        return response;
      }
      const rateLimited = isRateLimited(response);
      const retryable = rateLimited || response.status >= 500;
      if (retryable && attempt < this.maxAttempts) {
        const delay = retryDelay(response, attempt);
        if (delay !== void 0) {
          await response.body?.cancel().catch(() => void 0);
          await this.sleep(delay);
          continue;
        }
      }
      await response.body?.cancel().catch(() => void 0);
      throw new GitHubApiError(
        `GitHub API returned ${response.status}${rateLimited ? " (rate limited)" : ""}.`,
        response.status,
        rateLimited
      );
    }
    throw new GitHubApiError(errorMessage(lastError));
  }
};
async function sniffShebangs(client, files, ref) {
  if (!ref || /^0+$/.test(ref)) {
    return {};
  }
  const unknown = files.filter((file) => file.status !== "removed" && languageCandidates(file.path).length === 0).filter((file) => !/\.[^/]+$/.test(file.path)).slice(0, MAX_SHEBANG_LOOKUPS);
  const entries = await Promise.all(
    unknown.map(async (file) => {
      try {
        const line = await client.firstLine(file.path, ref);
        return line ? [file.path, line] : void 0;
      } catch {
        return void 0;
      }
    })
  );
  return Object.fromEntries(entries.filter((entry) => entry !== void 0));
}
function changedFileFromGitHub(file) {
  const status = file.status === "added" || file.status === "removed" || file.status === "renamed" ? file.status : "modified";
  return {
    additions: file.additions,
    deletions: file.deletions,
    path: file.filename ?? "",
    previousPath: status === "renamed" ? file.previous_filename : void 0,
    status
  };
}
function addOptional(left, right) {
  return left === void 0 && right === void 0 ? void 0 : (left ?? 0) + (right ?? 0);
}
function noteRateLimit(error2, notes) {
  if (error2 instanceof GitHubApiError && error2.rateLimited) {
    notes.push("GitHub API rate limit reached; some details come from the webhook payload.");
  }
}
function githubHeaders(token, accept) {
  return {
    Accept: accept,
    ...token ? { Authorization: `Bearer ${token}` } : {},
    "User-Agent": "DaisyCatTs-DaisyTracker",
    "X-GitHub-Api-Version": "2022-11-28"
  };
}
function isRateLimited(response) {
  return response.status === 429 || response.status === 403 && (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after"));
}
function retryDelay(response, attempt) {
  const retryAfter = Number.parseFloat(response.headers.get("retry-after") ?? "");
  if (Number.isFinite(retryAfter)) {
    const delay = retryAfter * 1e3;
    return delay <= MAX_RETRY_DELAY_MS ? delay : void 0;
  }
  const reset = Number.parseInt(response.headers.get("x-ratelimit-reset") ?? "", 10);
  if (response.headers.get("x-ratelimit-remaining") === "0" && Number.isFinite(reset)) {
    const delay = reset * 1e3 - Date.now();
    return delay <= MAX_RETRY_DELAY_MS ? Math.max(0, delay) : void 0;
  }
  return backoff(attempt);
}
function backoff(attempt) {
  const base = Math.min(500 * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS);
  return base + Math.floor(Math.random() * 250);
}
function canCompare(event) {
  return Boolean(
    event.before && event.after && !/^0+$/.test(event.before) && !/^0+$/.test(event.after)
  );
}
async function mapWithConcurrency(items, concurrency, mapper) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}
async function fetchWithTimeout(fetchImpl, url, init, timeoutMs) {
  try {
    return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error2) {
    if (error2 instanceof Error && (error2.name === "TimeoutError" || error2.name === "AbortError")) {
      throw new Error(`GitHub API request timed out after ${timeoutMs}ms.`);
    }
    throw error2;
  }
}
function defaultSleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
function errorMessage(error2) {
  return error2 instanceof Error ? error2.message : String(error2);
}
function shortSha2(sha) {
  return sha.slice(0, 7) || "unknown";
}

// src/repo-config.ts
var import_yaml = __toESM(require_dist());

// src/filter.ts
var DEPENDENCY_MESSAGE_PATTERNS = [
  /^build\(deps(?:-dev)?\):/i,
  /^chore\(deps(?:-dev)?\):/i,
  /^deps:/i,
  /^fix\(deps(?:-dev)?\):/i,
  /^update dependency /i,
  /^update .* dependencies/i,
  /^bump .+ from .+ to .+/i,
  /renovate/i,
  /dependabot/i
];
function shouldSkipDependencyUpdate(event, options) {
  const normalizedActor = event.actor.toLowerCase();
  const ignoredActor = options.ignoredActors.find(
    (actor) => actor.toLowerCase() === normalizedActor
  );
  if (ignoredActor) {
    return { reason: `actor ${ignoredActor}`, skip: true };
  }
  const ignoredBranch = options.ignoredBranches.find(
    (pattern) => globMatches(pattern, event.branch)
  );
  if (ignoredBranch) {
    return { reason: `branch ${event.branch} matched ${ignoredBranch}`, skip: true };
  }
  if (event.commits.length > 0 && event.commits.every((commit) => isDependencyUpdateMessage(commit.message))) {
    return { reason: "commit messages look like dependency updates", skip: true };
  }
  return { reason: "", skip: false };
}
function isDependencyUpdateMessage(message2) {
  const firstLine2 = message2.split("\n")[0]?.trim() || "";
  return DEPENDENCY_MESSAGE_PATTERNS.some((pattern) => pattern.test(firstLine2));
}
function globMatches(pattern, value) {
  const regex = new RegExp(`^${globToRegex(pattern)}$`, "i");
  return regex.test(value);
}
function globToRegex(pattern) {
  let regex = "";
  for (let index = 0; index < pattern.length; index += 1) {
    const character = pattern[index] || "";
    const nextCharacter = pattern[index + 1];
    if (character === "*" && nextCharacter === "*") {
      if (pattern[index + 2] === "/") {
        regex += "(?:.*/)?";
        index += 2;
      } else {
        regex += ".*";
        index += 1;
      }
      continue;
    }
    if (character === "*") {
      regex += "[^/]*";
      continue;
    }
    regex += escapeRegex(character);
  }
  return regex;
}
function escapeRegex(value) {
  return value.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
}

// src/repo-config.ts
var EMPTY_CONFIG = { areas: [], housekeeping: [], tests: [] };
var MIN_AREA_SHARE = 0.25;
var TEST_PATTERNS = [
  /(^|\/)(tests?|__tests__|specs?|e2e|integration-tests)\//i,
  /\.(test|spec|e2e)\.[a-z0-9]+$/i,
  /_(test|spec)\.(go|py|rs|rb|exs?|dart)$/i,
  /(^|\/)test_[^/]+\.py$/i,
  /(Test|Tests|Spec|IT)\.(kt|java|cs|scala|groovy|swift)$/
];
function githubRepoFiles(client, ref) {
  return { read: (path) => client.rawFile(path, ref) };
}
async function loadRepoConfig(files, path) {
  let raw;
  try {
    raw = await files.read(path);
  } catch (error2) {
    warn(`Could not read ${path}: ${error2 instanceof Error ? error2.message : String(error2)}`);
    return EMPTY_CONFIG;
  }
  if (!raw) {
    return EMPTY_CONFIG;
  }
  try {
    return parseRepoConfig((0, import_yaml.parse)(new TextDecoder().decode(raw)));
  } catch (error2) {
    warn(`Ignoring ${path}: ${error2 instanceof Error ? error2.message : String(error2)}`);
    return EMPTY_CONFIG;
  }
}
function parseRepoConfig(value) {
  if (value === null || value === void 0) {
    return EMPTY_CONFIG;
  }
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error("the file must be a mapping with areas, default, housekeeping or tests.");
  }
  const record = value;
  const areas = list(record.areas, "areas").map((entry, index) => {
    const area = asRecord(entry, `areas[${index}]`);
    const paths = stringList(area.paths, `areas[${index}].paths`);
    if (paths.length === 0) throw new Error(`areas[${index}].paths needs at least one glob.`);
    return { ...identity(area, `areas[${index}]`), paths };
  });
  return {
    areas,
    default: record.default === void 0 ? void 0 : identity(asRecord(record.default, "default"), "default"),
    housekeeping: stringList(record.housekeeping, "housekeeping"),
    tests: stringList(record.tests, "tests")
  };
}
function areaFor(config, files) {
  const weights = /* @__PURE__ */ new Map();
  let total = 0;
  for (const file of files) {
    if (isHousekeeping(config, file.path)) continue;
    total += Math.max(1, file.changes ?? 1);
    const area = config.areas.find(
      (candidate) => candidate.paths.some((pattern) => globMatches(pattern, file.path))
    );
    if (area) {
      weights.set(area, (weights.get(area) ?? 0) + Math.max(1, file.changes ?? 1));
    }
  }
  let best;
  let bestWeight = 0;
  for (const [area, weight] of weights) {
    if (weight > bestWeight) {
      best = area;
      bestWeight = weight;
    }
  }
  return bestWeight >= total * MIN_AREA_SHARE ? best : void 0;
}
function otherAreaCount(config, files, main) {
  if (!main) return 0;
  const touched = /* @__PURE__ */ new Set();
  for (const file of files) {
    if (isHousekeeping(config, file.path)) continue;
    const area = config.areas.find(
      (candidate) => candidate.paths.some((pattern) => globMatches(pattern, file.path))
    );
    if (area && area !== main) touched.add(area);
  }
  return touched.size;
}
function areaLabel(main, others) {
  return main ? `${main.name}${others > 0 ? ` +${others} more` : ""}` : void 0;
}
function isHousekeeping(config, path) {
  if (config.housekeeping.some((pattern) => globMatches(pattern, path))) return true;
  return classifyPath(path) === "generated" || BUNDLED_PATHS.test(path);
}
var BUNDLED_PATHS = /(^|\/)(node_modules|bower_components)\//;
function isTestPath(config, path) {
  return TEST_PATTERNS.some((pattern) => pattern.test(path)) || config.tests.some((pattern) => globMatches(pattern, path));
}
function senderOf(identityValue) {
  if (!identityValue) return void 0;
  return { avatar: avatarUrl(identityValue.icon), name: identityValue.name };
}
function avatarUrl(url) {
  const match = url?.match(
    /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i
  );
  if (!match) return url;
  const [, owner, repo, ref, path] = match;
  return `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${ref}/${path}`;
}
function identity(record, where) {
  if (typeof record.name !== "string" || !record.name.trim()) {
    throw new Error(`${where}.name is required.`);
  }
  const color = record.color === void 0 ? void 0 : parseColor(record.color, `${where}.color`);
  if (record.icon !== void 0 && typeof record.icon !== "string") {
    throw new Error(`${where}.icon must be a public https URL.`);
  }
  if (typeof record.icon === "string" && !/^https:[/][/]/i.test(record.icon)) {
    throw new Error(
      `${where}.icon must be a public https URL (Discord fetches message avatars itself).`
    );
  }
  return {
    name: record.name.trim(),
    ...typeof record.icon === "string" ? { icon: record.icon } : {},
    ...color === void 0 ? {} : { color }
  };
}
function parseColor(value, where) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 16777215) {
    return value;
  }
  if (typeof value === "string" && /^#?[0-9a-f]{6}$/i.test(value)) {
    return Number.parseInt(value.replace("#", ""), 16);
  }
  throw new Error(`${where} must be a colour like "#8957e5".`);
}
function list(value, where) {
  if (value === void 0) return [];
  if (!Array.isArray(value)) throw new Error(`${where} must be a list.`);
  return value;
}
function stringList(value, where) {
  const items = typeof value === "string" ? [value] : list(value, where);
  return items.map((item) => {
    if (typeof item !== "string" || !item.trim()) throw new Error(`${where} must list globs.`);
    return item.trim();
  });
}
function asRecord(value, where) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${where} must be a mapping.`);
  }
  return value;
}

// src/render.ts
var COMMIT_SUBJECT_LIMIT = 110;
var COMMITS_BLOCK_LIMIT = 1400;
var MERGE_COMMITS_SHOWN = 5;
function renderPush(event, enrichment, config, context = { repoConfig: EMPTY_CONFIG }) {
  const repoConfig = context.repoConfig;
  const latest = latestCommit(event);
  const pull = context.pull ?? pullFromCommits(event);
  const breakdown = analyzeLanguages(
    enrichment.files.map((file) => ({
      changes: typeof file.additions === "number" ? file.additions + (file.deletions ?? 0) : void 0,
      path: file.path,
      shebang: enrichment.shebangs[file.path]
    }))
  );
  const { accent, label, summary, title } = headline(event, pull, latest, context.area);
  const notes = [...pushNotes(event), ...enrichment.notes];
  const spec = {
    accent,
    blocks: [
      commitsBlock(event, config.maxCommits, pull),
      filesBlock(enrichment.files, repoConfig, config.maxFilesPerSection),
      notes.length ? notes.map((note) => `-# \u26A0\uFE0F ${note}`).join("\n") : void 0
    ].filter((block) => Boolean(block)),
    buttons: pushButtons(event, latest, pull),
    eyebrow: joinParts([
      areaLabel(context.area, otherAreaCount(repoConfig, enrichment.files, context.area)),
      label
    ]),
    facts: factsLine(
      enrichment,
      pull ? void 0 : breakdown,
      testEvidence(pull?.body),
      repoConfig
    ),
    icon: languageIcon(breakdown) ?? avatarIcon(event),
    sender: context.sender,
    meta: metaLine(event),
    summary,
    title
  };
  return renderCard(spec, config);
}
function renderDependencySummary(event, config, reason) {
  const latest = latestCommit(event);
  const files = filesFromCommits(event.commits);
  return renderCard(
    {
      accent: ACCENTS.dependency,
      blocks: latest ? [formatCommit(latest, event.actor)] : [],
      buttons: pushButtons(event, latest, void 0),
      eyebrow: "Dependencies",
      facts: `**${plural(event.commits.length, "commit")}** \xB7 ${plural(files.length, "file")} \xB7 ${escapeMarkdown(reason)}`,
      icon: avatarIcon(event),
      meta: metaLine(event),
      title: `\u{1F4E6} Dependency update on ${code(event.refName || "unknown")}`
    },
    config
  );
}
function renderRefDeleted(event, config) {
  const kind = event.refType === "tag" ? "tag" : event.refType === "branch" ? "branch" : "ref";
  return renderCard(
    {
      accent: ACCENTS.deleted,
      blocks: [],
      buttons: [{ label: "Repository", url: event.repository.url }],
      facts: `Last commit on it was ${code(shortSha(event.before))}.`,
      icon: avatarIcon(event),
      meta: metaLine(event),
      title: `\u{1F5D1}\uFE0F Deleted ${kind} ${code(event.refName || "unknown")}`
    },
    config
  );
}
function headline(event, pull, latest, area) {
  const ref = code(event.refName || "unknown");
  if (event.created && event.refType === "tag") {
    return { accent: ACCENTS.release, title: `\u{1F3F7}\uFE0F Tagged ${ref}` };
  }
  if (event.forced) {
    return { accent: ACCENTS.forced, title: `\u26A0\uFE0F Force-pushed ${ref}` };
  }
  if (event.created) {
    return { accent: area?.color ?? ACCENTS.push, title: `\u{1F331} New branch ${ref}` };
  }
  if (pull) {
    const parsed2 = conventionalTitle(pull.title ?? `#${pull.number}`);
    return {
      accent: area?.color ?? ACCENTS.merged,
      label: parsed2.label,
      summary: summaryParagraph(pull.body),
      title: `\u{1F500} Merged #${pull.number} \xB7 ${escapeMarkdown(parsed2.subject)}`
    };
  }
  const subjectCommit = meaningfulCommits(event).at(-1) ?? latest;
  const parsed = conventionalTitle(subjectCommit?.message ?? "");
  const more = event.commits.length > 1 ? ` (+${formatNumber(event.commits.length - 1)} more)` : "";
  const emoji = (parsed.breaking ? "\u{1F4A5}" : TYPE_EMOJI[parsed.type ?? ""]) ?? "\u2B06\uFE0F";
  return {
    accent: area?.color ?? ACCENTS.push,
    label: parsed.label,
    summary: summaryParagraph(commitBody(subjectCommit?.message), 240),
    title: `${emoji} ${escapeMarkdown(truncate2(parsed.subject, 160))}${more}`
  };
}
var TYPE_EMOJI = {
  build: "\u{1F6E0}\uFE0F",
  chore: "\u{1F9F9}",
  ci: "\u{1F6E0}\uFE0F",
  docs: "\u{1F4DD}",
  feat: "\u2728",
  fix: "\u{1F41B}",
  perf: "\u26A1",
  refactor: "\u267B\uFE0F",
  revert: "\u23EA",
  style: "\u{1F3A8}",
  test: "\u{1F9EA}"
};
function pullFromCommits(event) {
  const latest = latestCommit(event);
  const lines = (latest?.message ?? "").split("\n").map((line) => line.trim());
  const subject = lines[0] ?? "";
  const merge = subject.match(/^Merge pull request #(\d+) from \S+/);
  if (merge?.[1]) {
    return { number: Number(merge[1]), title: lines.slice(1).find(Boolean) };
  }
  const squash = subject.match(/^(.+?)\s+\(#(\d+)\)$/);
  if (squash?.[1] && squash[2] && event.commits.length === 1) {
    return { body: lines.slice(1).join("\n"), number: Number(squash[2]), title: squash[1] };
  }
  return void 0;
}
function factsLine(enrichment, breakdown, tests, repoConfig) {
  const parts = [];
  if (tests) {
    parts.push(testsChip(tests));
  }
  if (!enrichment.fileDetailsUnavailable && enrichment.fileCount > 0) {
    if (enrichment.stats) {
      parts.push(
        `**+${formatNumber(enrichment.stats.additions)}** / **\u2212${formatNumber(enrichment.stats.deletions)}**`
      );
    }
    const counted = enrichment.files.filter((file) => isHousekeeping(repoConfig, file.path)).length;
    const housekeeping = counted === enrichment.fileCount ? 0 : counted;
    const real = enrichment.fileCount - housekeeping;
    const capped = enrichment.fileCountCapped ? "+" : "";
    parts.push(
      `**${formatNumber(real)}${capped}** ${real === 1 && !capped ? "file" : "files"}${housekeeping ? ` + ${formatNumber(housekeeping)} housekeeping` : ""}`
    );
  }
  if (breakdown && !tests) {
    const languages = breakdown.shares.filter((share) => share.language !== UNKNOWN_LANGUAGE && share.share >= 0.1).slice(0, 2).map((share) => share.language.name);
    if (languages.length) parts.push(languages.join(", "));
  }
  return parts.length ? parts.join(" \xB7 ") : void 0;
}
function commitsBlock(event, maxCommits, pull) {
  const isMerge = Boolean(pull);
  const commits = meaningfulCommits(event);
  const syncMerges = event.commits.length - commits.length;
  const headline2 = pull?.title ? firstLine(pull.title).toLowerCase() : void 0;
  const listed = isMerge ? commits.filter(
    (commit) => !/^Merge pull request #/.test(commit.message) && firstLine(commit.message).toLowerCase() !== headline2
  ) : commits;
  if (listed.length <= 1) {
    return void 0;
  }
  const limit = isMerge ? Math.min(maxCommits, MERGE_COMMITS_SHOWN) : maxCommits;
  const lines = [];
  let length = 0;
  for (const commit of listed.slice(-limit).reverse()) {
    const line = formatCommit(commit, event.actor);
    if (length + line.length + 1 > COMMITS_BLOCK_LIMIT) break;
    lines.push(line);
    length += line.length + 1;
  }
  const extra = [];
  if (listed.length > lines.length)
    extra.push(`and ${plural(listed.length - lines.length, "earlier commit")}`);
  if (syncMerges > 0) extra.push(`${plural(syncMerges, "branch-sync merge")} hidden`);
  return [`**Commits**`, ...lines, ...extra.length ? [`-# ${extra.join(" \xB7 ")}`] : []].join("\n");
}
function formatCommit(commit, pusher) {
  const sha = code(shortSha(commit.id));
  const linked = isHttpUrl(commit.url) ? `[${sha}](${commit.url})` : sha;
  const subject = escapeMarkdown(truncate2(firstLine(commit.message), COMMIT_SUBJECT_LIMIT));
  const author = commit.authorUsername ?? commit.authorName;
  const byline = author && author.toLowerCase() !== pusher.toLowerCase() && author !== "Unknown author" ? ` \xB7 ${escapeMarkdown(author)}` : "";
  return `${linked} ${subject}${byline}`;
}
function filesBlock(files, repoConfig, maxPerGroup) {
  if (maxPerGroup === 0 || files.length === 0) {
    return void 0;
  }
  const housekeeping = files.filter((file) => isHousekeeping(repoConfig, file.path));
  const rest = files.filter((file) => !housekeeping.includes(file));
  const tests = rest.filter((file) => isTestPath(repoConfig, file.path));
  const changes = rest.filter((file) => !tests.includes(file));
  const lines = [];
  const group = (label, group2) => {
    if (group2.length === 0) return;
    const cap = label === "Tests" ? Math.max(1, Math.ceil(maxPerGroup / 2)) : maxPerGroup;
    lines.push(`**${label}**${group2.length > cap ? ` \xB7 ${group2.length}` : ""}`);
    const sorted = [...group2].sort(
      (left, right) => size(right) - size(left) || left.path.localeCompare(right.path)
    );
    for (const file of sorted.slice(0, cap)) lines.push(formatFile(file));
    if (group2.length > cap) lines.push(`-# and ${formatNumber(group2.length - cap)} more`);
  };
  if (changes.length === 0 && tests.length === 0) {
    group("Changes", housekeeping);
    return lines.join("\n");
  }
  group("Changes", changes);
  group("Tests", tests);
  if (housekeeping.length > 0) {
    const names = uniqueSuffixes(housekeeping.map((file) => file.path));
    const shown = names.slice(0, 3).map(code).join(", ");
    const more = names.length > 3 ? ` and ${names.length - 3} more` : "";
    lines.push(`-# +${plural(housekeeping.length, "housekeeping file")}: ${shown}${more}`);
  }
  return lines.join("\n");
}
function uniqueSuffixes(paths) {
  const parts = paths.map((path) => path.split("/"));
  const depth = parts.map(() => 1);
  for (let changed = true; changed; ) {
    changed = false;
    const names = parts.map((segments, index) => segments.slice(-(depth[index] ?? 1)).join("/"));
    names.forEach((name, index) => {
      const clash = names.some((other, otherIndex) => otherIndex !== index && other === name);
      const segments = parts[index] ?? [];
      if (clash && (depth[index] ?? 1) < segments.length) {
        depth[index] = (depth[index] ?? 1) + 1;
        changed = true;
      }
    });
  }
  return parts.map((segments, index) => segments.slice(-(depth[index] ?? 1)).join("/"));
}
function formatFile(file) {
  const path = file.status === "renamed" && file.previousPath ? `${code(shortPath(file.previousPath))} \u2192 ${code(shortPath(file.path))}` : code(shortPath(file.path));
  const delta = [];
  if (file.additions) delta.push(`+${formatNumber(file.additions)}`);
  if (file.deletions) delta.push(`\u2212${formatNumber(file.deletions)}`);
  const status = file.status === "added" ? "new" : file.status === "removed" ? "deleted" : void 0;
  return [path, delta.join(" "), status ? `\xB7 ${status}` : ""].filter(Boolean).join(" ");
}
function pushButtons(event, latest, pull) {
  const repo = event.repository.url;
  const buttons = [];
  if (pull && event.refType === "branch") {
    const url = pull.url ?? `${repo}/pull/${pull.number}`;
    buttons.push({ label: `Pull request #${pull.number}`, url });
  }
  if (event.refType === "tag" && event.created) {
    buttons.push({
      label: "View tag",
      url: `${repo}/releases/tag/${encodeURIComponent(event.refName)}`
    });
  }
  if (event.commits.length > 1 && event.compareUrl) {
    buttons.push({ label: "Compare", url: event.compareUrl });
  } else if (!pull && latest?.url) {
    buttons.push({ label: "View commit", url: latest.url });
  }
  return buttons;
}
function metaLine(event) {
  const who = event.sender?.url ? `[${escapeMarkdown(event.actor)}](${event.sender.url})` : escapeMarkdown(event.actor);
  const when = unixTime(latestCommit(event)?.timestamp);
  return joinParts([
    who,
    `[${escapeMarkdown(event.repository.name)}](${event.repository.url})`,
    code(event.refName || "unknown"),
    when ? `<t:${when}:R>` : void 0
  ]);
}
function languageIcon(breakdown) {
  const primary = breakdown?.primary;
  if (!primary || primary === UNKNOWN_LANGUAGE) return void 0;
  const url = languageIconUrl(primary);
  return url ? { description: primary.name, url } : void 0;
}
function avatarIcon(event) {
  const url = event.sender?.avatarUrl || event.repository.avatarUrl;
  return isHttpUrl(url) ? { description: event.actor, url } : void 0;
}
function pushNotes(event) {
  const notes = [];
  if (event.forced) notes.push("History was rewritten by a force push.");
  if (event.commitsCapped)
    notes.push("GitHub sends at most 2048 commits per push; some are not listed.");
  return notes;
}
function meaningfulCommits(event) {
  const commits = event.commits.filter(
    (commit) => !/^Merge (remote-tracking )?branch '[^']+'( of \S+)?( into \S+)?$/.test(
      firstLine(commit.message)
    )
  );
  return commits.length > 0 ? commits : event.commits;
}
function commitBody(message2) {
  const body = (message2 ?? "").split("\n").slice(1).join("\n").trim();
  return body || void 0;
}
function latestCommit(event) {
  return event.headCommit || event.commits.at(-1);
}
function size(file) {
  return (file.additions ?? 0) + (file.deletions ?? 0);
}
function shortPath(path, limit = 44) {
  if (path.length <= limit) return path;
  const parts = path.split("/");
  let result = parts.pop() ?? path;
  while (parts.length > 0 && `\u2026/${parts.at(-1)}/${result}`.length <= limit) {
    result = `${parts.pop()}/${result}`;
  }
  return result.length > limit ? `\u2026${result.slice(-(limit - 1))}` : `\u2026/${result}`;
}
function joinParts(parts) {
  const present = parts.filter((part) => Boolean(part));
  return present.length ? present.join(" \xB7 ") : void 0;
}

// src/activity.ts
var ACTIVITY_EVENTS = [
  "pull_request",
  "pull_request_review",
  "release",
  "workflow_run",
  "issues"
];
var FAILED_CONCLUSIONS = /* @__PURE__ */ new Set(["failure", "timed_out", "startup_failure"]);
async function buildActivityCard(eventName, payload, context) {
  const actor = payload.sender?.login ?? "";
  if (context.config.dependencyUpdates === "silent" && context.config.ignoredActors.some((ignored) => ignored.toLowerCase() === actor.toLowerCase())) {
    return { skip: `actor ${actor} is ignored` };
  }
  const result = await cardFor(eventName, payload, context);
  if ("card" in result) {
  }
  return result;
}
async function cardFor(eventName, payload, context) {
  switch (eventName) {
    case "pull_request":
      return pullRequestCard(payload, context);
    case "pull_request_review":
      return reviewCard(payload, context);
    case "release":
      return releaseCard(payload, context);
    case "workflow_run":
      return workflowRunCard(payload, context);
    case "issues":
      return issueCard(payload, context);
  }
}
async function pullRequestCard(payload, context) {
  const pr = payload.pull_request;
  if (!pr?.number) return { skip: "the payload has no pull request" };
  const action = payload.action ?? "";
  let emoji;
  let verb;
  let accent;
  if (action === "opened" || action === "reopened") {
    [emoji, verb, accent] = pr.draft ? ["\u{1F4DD}", "Draft", ACCENTS.draft] : ["\u{1F195}", action === "reopened" ? "Reopened" : "Opened", ACCENTS.opened];
  } else if (action === "ready_for_review") {
    [emoji, verb, accent] = ["\u{1F440}", "Ready for review", ACCENTS.opened];
  } else if (action === "closed" && pr.merged) {
    if (context.config.sendOnEvents.includes("push")) {
      return { skip: "merged pull requests are reported by the push to the base branch" };
    }
    [emoji, verb, accent] = ["\u{1F500}", "Merged", ACCENTS.merged];
  } else if (action === "closed") {
    [emoji, verb, accent] = ["\u2716\uFE0F", "Closed", ACCENTS.closed];
  } else {
    return { skip: `pull_request ${action} is not reported` };
  }
  const files = await pullFiles(pr.number, context);
  const area = files ? areaFor(context.repoConfig, files.map(withChanges)) : void 0;
  const parsed = conventionalTitle(pr.title ?? "");
  const tests = testEvidence(pr.body);
  const brief = action === "closed" && !pr.merged;
  return {
    card: {
      accent: area?.color && accent === ACCENTS.merged ? area.color : accent,
      blocks: files && !brief ? [filesBlock(files, context.repoConfig, context.config.maxFilesPerSection)].filter(
        isString
      ) : [],
      buttons: brief ? [{ label: `Pull request #${pr.number}`, url: pr.html_url }] : pullButtons(pr.html_url, pr.number),
      eyebrow: joinParts([
        areaLabel(area, files ? otherAreaCount(context.repoConfig, files, area) : 0),
        parsed.label,
        brief || pr.merged ? void 0 : branchFlow(pr)
      ]),
      facts: brief ? void 0 : joinParts([
        tests ? testsFact(tests) : void 0,
        typeof pr.additions === "number" ? `**+${formatNumber(pr.additions)}** / **\u2212${formatNumber(pr.deletions ?? 0)}**` : void 0,
        typeof pr.changed_files === "number" ? `**${formatNumber(pr.changed_files)}** ${pr.changed_files === 1 ? "file" : "files"}` : void 0
      ]),
      sender: senderFor(area, context),
      icon: languageIcon(languagesOf(files)) ?? userIcon(pr.user ?? payload.sender),
      meta: meta(pr.user ?? payload.sender, payload.repository, pr.updated_at),
      summary: brief ? void 0 : summaryParagraph(pr.body),
      title: `${emoji} ${verb} #${pr.number} \xB7 ${escapeMarkdown(truncate2(parsed.subject, 160))}`
    }
  };
}
async function reviewCard(payload, context) {
  const pr = payload.pull_request;
  const review = payload.review;
  if (!pr?.number || !review) return { skip: "the payload has no review" };
  const state = (review.state ?? "").toLowerCase();
  if (state !== "approved" && state !== "changes_requested") {
    return { skip: `reviews that only comment are not reported` };
  }
  const approved = state === "approved";
  const parsed = conventionalTitle(pr.title ?? "");
  const files = await pullFiles(pr.number, context);
  const area = files ? areaFor(context.repoConfig, files.map(withChanges)) : void 0;
  return {
    card: {
      accent: approved ? ACCENTS.approved : ACCENTS.review,
      blocks: [],
      buttons: [
        {
          label: approved ? "View review" : "See requested changes",
          url: review.html_url ?? pr.html_url
        }
      ],
      eyebrow: joinParts([area?.name, parsed.label]),
      sender: senderFor(area, context),
      icon: languageIcon(languagesOf(files)) ?? userIcon(review.user),
      meta: meta(review.user ?? payload.sender, payload.repository, review.submitted_at),
      summary: summaryParagraph(review.body),
      title: `${approved ? "\u2705 Approved" : "\u270B Changes requested on"} #${pr.number} \xB7 ${escapeMarkdown(truncate2(parsed.subject, 160))}`
    }
  };
}
async function releaseCard(payload, context) {
  const release = payload.release;
  if (payload.action !== "published" || !release?.tag_name) {
    return { skip: `release ${payload.action ?? ""} is not reported` };
  }
  const name = release.name?.trim();
  const named = Boolean(name && name !== release.tag_name);
  const highlights = releaseHighlights(release.body);
  const defaults = context.repoConfig.default;
  return {
    card: {
      accent: defaults?.color ?? ACCENTS.release,
      blocks: highlights ? [highlights] : [],
      buttons: [{ label: "Release notes", url: release.html_url }],
      eyebrow: joinParts([
        defaults?.name,
        release.prerelease ? "Pre-release" : "Release",
        named ? code(release.tag_name) : void 0
      ]),
      sender: senderFor(defaults, context),
      icon: userIcon(release.author ?? payload.sender),
      meta: meta(release.author ?? payload.sender, payload.repository, release.published_at),
      summary: (name ?? "").includes(": ") ? softenMarkdown(truncate2((name ?? "").split(/:\s+/).slice(1).join(": "), 240)) : highlights ? void 0 : summaryParagraph(release.body),
      title: named ? `\u{1F680} ${softenMarkdown(truncate2((name ?? "").split(/:\s+/)[0] ?? "", 120))}` : `\u{1F680} Released ${code(release.tag_name)}`
    }
  };
}
async function workflowRunCard(payload, context) {
  const run2 = payload.workflow_run;
  if (payload.action !== "completed" || !run2) return { skip: "the workflow run has not completed" };
  if (!FAILED_CONCLUSIONS.has(run2.conclusion ?? "")) {
    return { skip: `workflow runs that end in ${run2.conclusion ?? "nothing"} are not reported` };
  }
  const verb = run2.conclusion === "timed_out" ? "timed out" : "failed";
  const name = (run2.name ?? "Workflow").replace(/\s*[-–]\s*Update #\d+$/, "").replace(/\s+#\d+$/, "");
  const commit = run2.head_commit?.message ? commitHeadline(run2.head_commit.message) : run2.display_title;
  const repoUrl = payload.repository?.html_url;
  const bot = /\[bot\]$/.test(payload.sender?.login ?? "");
  const step = await failedStep(run2.id, context);
  const branch = code(run2.head_branch ?? "unknown");
  return {
    card: {
      accent: ACCENTS.failed,
      blocks: [],
      buttons: [
        { label: "Run logs", url: run2.html_url },
        {
          label: "Commit",
          url: repoUrl && run2.head_sha ? `${repoUrl}/commit/${run2.head_sha}` : void 0
        }
      ],
      eyebrow: joinParts([context.repoConfig.default?.name, bot ? "Bot run" : "CI"]),
      facts: joinParts([
        step ? `Failed at **${escapeMarkdown(truncate2(step, 120))}**` : void 0,
        run2.run_attempt && run2.run_attempt > 1 ? `attempt ${run2.run_attempt}` : void 0
      ]),
      sender: senderFor(context.repoConfig.default, context),
      icon: userIcon(payload.sender),
      meta: meta(payload.sender, payload.repository, run2.updated_at),
      // The commit the run checked out, not the cause: say so, so a merged PR doesn't read as the culprit.
      summary: commit ? `Ran on ${branch} at ${code((run2.head_sha ?? "").slice(0, 7) || "?")}: ${escapeMarkdown(truncate2(commit, 160))}` : void 0,
      title: `\u274C ${escapeMarkdown(truncate2(name, 120))} ${verb}`
    }
  };
}
async function failedStep(runId, context) {
  if (!runId || !context.client) return void 0;
  try {
    return await context.client.failedStep(runId);
  } catch (error2) {
    warn(
      `Could not read the failed step of run ${runId}: ${error2 instanceof Error ? error2.message : String(error2)}`
    );
    return void 0;
  }
}
async function issueCard(payload, context) {
  const issue = payload.issue;
  if (!issue?.number) return { skip: "the payload has no issue" };
  if (issue.pull_request) return { skip: "pull request comments are not issues" };
  const action = payload.action ?? "";
  let emoji;
  let verb;
  let accent;
  if (action === "opened") {
    [emoji, verb, accent] = ["\u{1F4CC}", "New issue", ACCENTS.issue];
  } else if (action === "reopened") {
    [emoji, verb, accent] = ["\u{1F501}", "Reopened issue", ACCENTS.issue];
  } else if (action === "closed") {
    [emoji, verb, accent] = issue.state_reason === "not_planned" ? ["\u2716\uFE0F", "Closed as not planned", ACCENTS.closed] : ["\u2705", "Closed as completed", ACCENTS.merged];
  } else {
    return { skip: `issues ${action} is not reported` };
  }
  const labelNames = (issue.labels ?? []).map((label) => label.name).filter(isString);
  const area = areaFromLabels(context.repoConfig, labelNames);
  const labels = labelNames.filter((name) => !area?.name.toLowerCase().endsWith(name.toLowerCase())).slice(0, 3).map((name) => escapeMarkdown(name));
  return {
    card: {
      accent,
      blocks: [],
      buttons: [{ label: `Issue #${issue.number}`, url: issue.html_url }],
      eyebrow: joinParts([(area ?? context.repoConfig.default)?.name, ...labels]),
      sender: senderFor(area, context),
      icon: userIcon(issue.user),
      meta: meta(
        action === "closed" ? payload.sender : issue.user,
        payload.repository,
        issue.updated_at
      ),
      summary: action === "closed" ? void 0 : summaryParagraph(issue.body),
      title: `${emoji} ${verb} #${issue.number} \xB7 ${escapeMarkdown(truncate2(issue.title ?? "", 160))}`
    }
  };
}
function releaseHighlights(body) {
  if (!body) return void 0;
  const items = [];
  for (const line of body.split(/\r?\n/)) {
    const bullet = line.match(/^(\s*)[-*]\s+(?!\[[ xX]\])(\S.*)$/);
    if (!bullet?.[2]) continue;
    const content = softenMarkdown(bullet[2]).trim().replace(/[;,]$/, "");
    const nested = (bullet[1]?.length ?? 0) >= 2;
    if (nested && items.length > 0) {
      const parent = items[items.length - 1];
      items[items.length - 1] = /:\**$/.test(parent) ? `${parent} ${content}` : `${parent}; ${content}`;
    } else if (!nested) {
      items.push(content);
    }
  }
  if (items.length === 0) return void 0;
  const ordered = [
    ...items.filter((item) => WARNING_WORDS.test(item)).map((item) => `\u26A0\uFE0F ${item}`),
    ...items.filter((item) => !WARNING_WORDS.test(item))
  ];
  items.splice(0, items.length, ...ordered);
  const shown = items.slice(0, 6).map((item) => `- ${clause(item.replace(/[;:]$/, ""), 120)}`);
  if (items.length > 6) shown.push(`-# and ${plural(items.length - 6, "more change")}`);
  return [`**Highlights**`, ...shown].join("\n");
}
function areaFromLabels(config, labels) {
  const wanted = labels.map((label) => label.toLowerCase());
  return config.areas.find((area) => {
    const name = area.name.toLowerCase();
    return wanted.some((label) => name === label || name.endsWith(` ${label}`));
  });
}
function clause(value, limit) {
  if (value.length <= limit) return value;
  const cut = Math.max(value.lastIndexOf("; ", limit), value.lastIndexOf(". ", limit));
  if (cut > 20) return value.slice(0, cut);
  const space = value.lastIndexOf(" ", limit - 1);
  return `${value.slice(0, space > 20 ? space : limit - 1)}\u2026`;
}
var WARNING_WORDS = /\b(held|on hold|rolled back|reverted|blocked|broken|withdrawn|known issue)\b/i;
function commitHeadline(message2) {
  const lines = message2.split("\n").map((line) => line.trim());
  const merge = lines[0]?.match(/^Merge pull request #(\d+) from \S+/);
  const title = lines.slice(1).find(Boolean);
  return merge && title ? `Merged #${merge[1]} \xB7 ${title}` : firstLine(message2);
}
async function pullFiles(number, context) {
  if (!context.client) return void 0;
  try {
    return await context.client.pullRequestFiles(number);
  } catch (error2) {
    warn(
      `Could not list the files of #${number}: ${error2 instanceof Error ? error2.message : String(error2)}`
    );
    return void 0;
  }
}
function senderFor(identity2, context) {
  return senderOf(identity2 ?? context.repoConfig.default);
}
function pullButtons(url, number) {
  return [
    { label: `Pull request #${number}`, url },
    { label: "Files", url: url ? `${url}/files` : void 0 }
  ];
}
function branchFlow(pr) {
  const base = pr.base?.ref;
  if (!pr.head?.ref || !base || base === "main" || base === "master") return void 0;
  return `into ${code(base)}`;
}
function testsFact(tests) {
  return testsChip(tests);
}
function meta(user, repository, timestamp, branch) {
  const who = user?.login ? user.html_url ? `[${escapeMarkdown(user.login)}](${user.html_url})` : escapeMarkdown(user.login) : void 0;
  const repo = repository?.full_name ? repository.html_url ? `[${escapeMarkdown(repository.full_name.split("/").pop() ?? repository.full_name)}](${repository.html_url})` : escapeMarkdown(repository.full_name) : void 0;
  const when = unixTime(timestamp);
  return joinParts([who, repo, branch ? code(branch) : void 0, when ? `<t:${when}:R>` : void 0]) ?? "GitHub";
}
function userIcon(user) {
  return isHttpUrl(user?.avatar_url) ? { description: user?.login ?? "avatar", url: user.avatar_url } : void 0;
}
function languagesOf(files) {
  return files?.length ? analyzeLanguages(files.map(withChanges)) : void 0;
}
function withChanges(file) {
  return {
    changes: typeof file.additions === "number" ? file.additions + (file.deletions ?? 0) : void 0,
    path: file.path
  };
}
function isString(value) {
  return typeof value === "string" && value.length > 0;
}

// src/config.ts
var DEFAULT_IGNORED_ACTORS = ["dependabot[bot]", "renovate[bot]", "github-actions[bot]"];
var DEFAULT_IGNORED_BRANCHES = ["renovate/**", "dependabot/**"];
var SUPPORTED_EVENTS = [
  "push",
  "pull_request",
  "pull_request_review",
  "release",
  "workflow_run",
  "issues"
];
function readActionConfig(env = process.env) {
  const githubTokenInput = parseToken(getInput("github-token", env));
  return {
    avatarUrl: getInput("avatar-url", env),
    configFile: getInput("config-file", env) || ".github/daisytracker.yml",
    color: parseOptionalColor(getInput("color", env)),
    dependencyUpdates: parseDependencyUpdateMode(getInput("dependency-updates", env) || "silent"),
    discordWebhookUrl: getInput("discord-webhook-url", env) || env.DISCORD_WEBHOOK_URL || "",
    failOnError: parseBoolean(getInput("fail-on-error", env), true),
    githubToken: githubTokenInput || parseToken(env.GITHUB_TOKEN || ""),
    ignoredActors: parseCsv(getInput("ignored-actors", env), DEFAULT_IGNORED_ACTORS),
    ignoredBranches: parseCsv(getInput("ignored-branches", env), DEFAULT_IGNORED_BRANCHES),
    maxCommits: parsePositiveInteger(getInput("max-commits", env), 10, 1, 50),
    maxFilesPerSection: parsePositiveInteger(getInput("max-files-per-section", env), 6, 0, 50),
    maxMessages: parsePositiveInteger(getInput("max-messages", env), 5, 1, 10),
    sendOnEvents: parseCsv(getInput("send-on-events", env), SUPPORTED_EVENTS).map(
      (event) => event.toLowerCase()
    ),
    suppressMentions: parseBoolean(getInput("suppress-mentions", env), true),
    threadId: getInput("thread-id", env),
    threadName: getInput("thread-name", env),
    title: getInput("title", env),
    username: getInput("username", env)
  };
}
function getInput(name, env = process.env) {
  const normalized = name.replace(/ /g, "_").toUpperCase();
  const candidates = [`INPUT_${normalized}`, `INPUT_${normalized.replace(/-/g, "_")}`];
  for (const candidate of candidates) {
    const value = env[candidate];
    if (typeof value === "string" && value.trim() !== "") {
      return value.trim();
    }
  }
  return "";
}
function shouldFailOnError(env = process.env) {
  return parseBoolean(getInput("fail-on-error", env), true);
}
function parseCsv(value, fallback) {
  const items = value.split(",").map((item) => item.trim()).filter(Boolean);
  return items.length > 0 ? items : fallback;
}
function parsePositiveInteger(value, fallback, minimum, maximum) {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) {
    warn(`Invalid numeric input "${value}". Falling back to ${fallback}.`);
    return fallback;
  }
  return Math.min(Math.max(parsed, minimum), maximum);
}
function parseBoolean(value, fallback) {
  if (!value) {
    return fallback;
  }
  const normalized = value.toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }
  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }
  warn(`Invalid boolean input "${value}". Falling back to ${fallback}.`);
  return fallback;
}
function parseDependencyUpdateMode(value) {
  const normalized = value.toLowerCase();
  if (normalized === "compact" || normalized === "full" || normalized === "silent") {
    return normalized;
  }
  warn(`Invalid dependency-updates value "${value}". Falling back to "silent".`);
  return "silent";
}
function parseToken(value) {
  return value.includes("${{") ? "" : value;
}
function parseOptionalColor(value) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "auto") {
    return void 0;
  }
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    return Number.parseInt(trimmed.slice(1), 16);
  }
  if (/^0x[0-9a-f]{6}$/i.test(trimmed)) {
    return Number.parseInt(trimmed.slice(2), 16);
  }
  if (/^\d+$/.test(trimmed)) {
    return Math.min(Number.parseInt(trimmed, 10), 16777215);
  }
  warn(`Invalid color value "${value}". Falling back to automatic language color.`);
  return void 0;
}

// src/discord.ts
var DEFAULT_MAX_ATTEMPTS2 = 4;
var DEFAULT_TIMEOUT_MS2 = 15e3;
var MAX_RETRY_DELAY_MS2 = 3e4;
var AVATAR_WARM_TIMEOUT_MS = 5e3;
var AVATAR_RETRY_DELAY_MS = 1500;
async function sendDiscordMessages(webhookUrl, messages, options = {}) {
  validateWebhookUrl(webhookUrl);
  for (const message2 of messages) {
    validateMessage(message2);
  }
  const delivered = [];
  let threadId = options.threadId;
  let waitBeforeNext = 0;
  const sleep = options.sleep ?? defaultSleep2;
  for (const message2 of messages) {
    if (waitBeforeNext > 0) {
      await sleep(waitBeforeNext);
    }
    const body = threadId ? { ...message2, thread_name: void 0 } : message2;
    const fetchImpl = options.fetch ?? globalThis.fetch;
    let result;
    try {
      await warmAvatar(fetchImpl, body.avatar_url);
      result = await sendWithRetry(webhookUrl, body, { ...options, sleep, threadId });
      if (result.message.avatarFetched === false && result.message.id && !body.thread_name) {
        await deleteMessage(fetchImpl, webhookUrl, result.message.id, threadId);
        await sleep(AVATAR_RETRY_DELAY_MS);
        await warmAvatar(fetchImpl, body.avatar_url);
        result = await sendWithRetry(webhookUrl, body, { ...options, sleep, threadId });
        if (result.message.avatarFetched === false && result.message.id) {
          await deleteMessage(fetchImpl, webhookUrl, result.message.id, threadId);
          const plain = { ...body, avatar_url: void 0, username: void 0 };
          result = await sendWithRetry(webhookUrl, plain, { ...options, sleep, threadId });
          result.message.fellBackToWebhook = true;
        }
      }
    } catch (error2) {
      throw withDelivered(error2, delivered);
    }
    delivered.push(result.message);
    waitBeforeNext = result.bucketEmptyForMs;
    if (!threadId && message2.thread_name) {
      if (!result.message.channelId) {
        throw withDelivered(
          new DaisyTrackerError(
            "Discord created the forum thread but returned no channel id; the follow-up cards were not sent.",
            { kind: "delivery" }
          ),
          delivered
        );
      }
      threadId = result.message.channelId;
    }
  }
  return delivered;
}
async function sendWithRetry(webhookUrl, message2, options) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS2;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS2;
  const url = executeUrl(webhookUrl, options.threadId);
  const secrets = [...options.redactValues ?? [], webhookToken(webhookUrl)];
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...requestBody(message2),
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error2) {
      if (attempt < maxAttempts && !isTimeout(error2)) {
        await options.sleep(backoff2(attempt));
        continue;
      }
      const reason = isTimeout(error2) ? `no answer within ${timeoutMs}ms` : error2 instanceof Error ? error2.message : String(error2);
      throw new DaisyTrackerError(
        `Discord did not answer for ${redactWebhookUrl(webhookUrl)}: ${redactSecrets(reason, secrets)}`,
        { cause: error2, kind: "delivery", retryable: true }
      );
    }
    if (response.ok) {
      return {
        bucketEmptyForMs: emptyBucketDelay(response),
        message: await deliveredMessage(response, message2)
      };
    }
    if (response.status === 401 || response.status === 403 || response.status === 404) {
      throw new DaisyTrackerError(
        `${await failureMessage(webhookUrl, response, secrets)} (check that the webhook still exists and the URL secret is current)`,
        { kind: "configuration" }
      );
    }
    const retryable = response.status === 429 || [502, 503, 504].includes(response.status);
    if (retryable && attempt < maxAttempts) {
      const delay = await retryDelay2(response, attempt);
      await response.body?.cancel().catch(() => void 0);
      await options.sleep(delay);
      continue;
    }
    throw new DaisyTrackerError(await failureMessage(webhookUrl, response, secrets), {
      kind: "delivery",
      retryable
    });
  }
}
async function warmAvatar(fetchImpl, url) {
  if (!url) return;
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(AVATAR_WARM_TIMEOUT_MS) });
    await response.arrayBuffer();
  } catch {
  }
}
async function deleteMessage(fetchImpl, webhookUrl, messageId, threadId) {
  const url = new URL(`${webhookUrl.replace(/\/$/, "")}/messages/${messageId}`);
  if (threadId) url.searchParams.set("thread_id", threadId);
  try {
    const response = await fetchImpl(url.toString(), {
      method: "DELETE",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS2)
    });
    await response.body?.cancel().catch(() => void 0);
  } catch {
  }
}
function requestBody(message2) {
  const userAgent = "DaisyTracker (https://github.com/DaisyCatTs/DaisyTracker, 2)";
  const { files, ...payload } = message2;
  if (!files || files.length === 0) {
    return {
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json", "User-Agent": userAgent }
    };
  }
  const form = new FormData();
  form.set(
    "payload_json",
    JSON.stringify({
      ...payload,
      attachments: files.map((file, id) => ({ filename: file.name, id }))
    })
  );
  files.forEach((file, id) => {
    form.set(
      `files[${id}]`,
      new Blob([new Uint8Array(file.data)], { type: file.contentType }),
      file.name
    );
  });
  return { body: form, headers: { "User-Agent": userAgent } };
}
function withDelivered(error2, delivered) {
  if (delivered.length === 0 || !(error2 instanceof DaisyTrackerError)) {
    return error2;
  }
  const ids = delivered.map((message2) => message2.id ?? "?").join(", ");
  return new DaisyTrackerError(`${error2.message} Already delivered: ${ids}.`, {
    cause: error2,
    kind: error2.kind,
    retryable: error2.retryable
  });
}
async function deliveredMessage(response, message2) {
  const components = countComponents(message2.components);
  try {
    const data = await response.json();
    return {
      ...message2.avatar_url ? { avatarFetched: Boolean(data.author?.avatar) } : {},
      channelId: data.channel_id,
      components,
      flags: data.flags,
      id: data.id
    };
  } catch {
    return { components };
  }
}
function validateWebhookUrl(webhookUrl) {
  let parsed;
  try {
    parsed = new URL(webhookUrl);
  } catch {
    throw new DaisyTrackerError("The Discord webhook URL is not a valid URL.", {
      kind: "configuration"
    });
  }
  if (parsed.protocol !== "https:") {
    throw new DaisyTrackerError("The Discord webhook URL must use https.", {
      kind: "configuration"
    });
  }
  if (!/\/api(\/v\d+)?\/webhooks\/\d+\/[^/]+\/?$/.test(parsed.pathname)) {
    throw new DaisyTrackerError(
      "The Discord webhook URL should look like https://discord.com/api/webhooks/<id>/<token>.",
      { kind: "configuration" }
    );
  }
}
function executeUrl(webhookUrl, threadId) {
  const url = new URL(webhookUrl);
  url.searchParams.set("wait", "true");
  url.searchParams.set("with_components", "true");
  if (threadId) {
    url.searchParams.set("thread_id", threadId);
  }
  return url.toString();
}
function emptyBucketDelay(response) {
  if (response.headers.get("x-ratelimit-remaining") !== "0") {
    return 0;
  }
  const resetAfter = Number.parseFloat(response.headers.get("x-ratelimit-reset-after") ?? "");
  return Number.isFinite(resetAfter) ? Math.min(resetAfter * 1e3, MAX_RETRY_DELAY_MS2) : 1e3;
}
async function retryDelay2(response, attempt) {
  if (response.status === 429) {
    try {
      const data = await response.clone().json();
      if (typeof data.retry_after === "number") {
        return clampDelay(data.retry_after * 1e3);
      }
    } catch {
    }
  }
  for (const header of ["retry-after", "x-ratelimit-reset-after"]) {
    const seconds = Number.parseFloat(response.headers.get(header) ?? "");
    if (Number.isFinite(seconds)) {
      return clampDelay(seconds * 1e3);
    }
  }
  return backoff2(attempt);
}
async function failureMessage(webhookUrl, response, secrets) {
  let detail = response.statusText;
  try {
    detail = (await response.text()).slice(0, 600) || detail;
  } catch {
  }
  return `Discord rejected the message with ${response.status} for ${redactWebhookUrl(
    webhookUrl
  )}: ${redactSecrets(detail, secrets)}`;
}
function clampDelay(milliseconds) {
  return Math.min(Math.max(0, milliseconds) + 50, MAX_RETRY_DELAY_MS2);
}
function backoff2(attempt) {
  return Math.min(1e3 * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS2) + Math.floor(Math.random() * 250);
}
function isTimeout(error2) {
  return error2 instanceof Error && (error2.name === "TimeoutError" || error2.name === "AbortError");
}
function webhookToken(webhookUrl) {
  try {
    return new URL(webhookUrl).pathname.split("/").filter(Boolean).at(-1) ?? "";
  } catch {
    return "";
  }
}
function defaultSleep2(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// src/github-event.ts
var import_promises = require("node:fs/promises");
var GITHUB_PUSH_COMMIT_PAYLOAD_LIMIT = 2048;
async function readEventPayload(env = process.env) {
  const eventPath = env.GITHUB_EVENT_PATH;
  if (!eventPath) {
    throw new DaisyTrackerError(
      "Missing GITHUB_EVENT_PATH. DaisyTracker must run inside GitHub Actions.",
      { kind: "configuration" }
    );
  }
  try {
    return JSON.parse(await (0, import_promises.readFile)(eventPath, "utf8"));
  } catch (error2) {
    throw new DaisyTrackerError("Could not read or parse the GitHub event payload.", {
      cause: error2,
      kind: "configuration"
    });
  }
}
function normalizePushPayload(payload, env = process.env) {
  const repository = normalizeRepository(payload.repository);
  const commits = (payload.commits || []).map((commit) => normalizeCommit(commit));
  const headCommit = payload.head_commit ? normalizeCommit(payload.head_commit) : commits.at(-1);
  const actor = env.GITHUB_ACTOR || payload.sender?.login || payload.pusher?.name || "unknown";
  const ref = payload.ref || env.GITHUB_REF || "";
  const refType = refTypeFromRef(ref);
  const refName = refNameFromRef(ref);
  const runUrl = env.GITHUB_RUN_ID ? `${repository.url}/actions/runs/${env.GITHUB_RUN_ID}` : void 0;
  return {
    actor,
    after: payload.after || headCommit?.id || "",
    before: payload.before || "",
    branch: refName,
    commits,
    commitsCapped: commits.length >= GITHUB_PUSH_COMMIT_PAYLOAD_LIMIT,
    compareUrl: payload.compare,
    created: Boolean(payload.created),
    deleted: Boolean(payload.deleted),
    eventName: "push",
    forced: Boolean(payload.forced),
    headCommit,
    ref,
    refName,
    refType,
    repository,
    runUrl,
    sender: normalizeSender(payload.sender)
  };
}
function normalizeRepository(repository) {
  const fullName = repository?.full_name || "unknown/unknown";
  const [owner = "unknown", name = repository?.name || "unknown"] = fullName.split("/");
  return {
    avatarUrl: repository?.owner?.avatar_url,
    defaultBranch: repository?.default_branch,
    fullName,
    name,
    owner: repository?.owner?.login || repository?.owner?.name || owner,
    url: repository?.html_url || `https://github.com/${fullName}`
  };
}
function normalizeSender(sender) {
  if (!sender?.login) {
    return void 0;
  }
  return {
    avatarUrl: sender.avatar_url,
    login: sender.login,
    url: sender.html_url || `https://github.com/${sender.login}`
  };
}
function normalizeCommit(commit) {
  const authorName = commit.author?.name || commit.committer?.name || "Unknown author";
  const authorUsername = commit.author?.username || commit.committer?.username;
  return {
    ...fileGroupsFromCommit(commit),
    authorName,
    authorUsername,
    id: commit.id || "",
    message: commit.message || "",
    timestamp: commit.timestamp,
    url: commit.url || ""
  };
}
function fileGroupsFromCommit(commit) {
  return {
    added: commit.added || [],
    modified: commit.modified || [],
    removed: commit.removed || []
  };
}
function refNameFromRef(ref) {
  return ref.replace(/^refs\/heads\//, "").replace(/^refs\/tags\//, "");
}
function refTypeFromRef(ref) {
  if (ref.startsWith("refs/heads/")) {
    return "branch";
  }
  if (ref.startsWith("refs/tags/")) {
    return "tag";
  }
  return "unknown";
}

// src/action.ts
async function run(env = process.env, fetchImpl = globalThis.fetch) {
  let config;
  try {
    config = readActionConfig(env);
    const eventName = (env.GITHUB_EVENT_NAME || "push").toLowerCase();
    if (!config.sendOnEvents.includes(eventName)) {
      info(`DaisyTracker skipped "${eventName}": send-on-events does not include it.`);
      return;
    }
    if (eventName !== "push" && !isActivityEvent(eventName)) {
      info(`DaisyTracker does not report "${eventName}" events; skipped.`);
      return;
    }
    if (!config.discordWebhookUrl) {
      throw new DaisyTrackerError(
        "Missing Discord webhook URL. Set the discord-webhook-url input or DISCORD_WEBHOOK_URL.",
        { kind: "configuration" }
      );
    }
    mask(config.discordWebhookUrl);
    mask(config.githubToken);
    const payload = await readEventPayload(env);
    const repository = payload.repository?.full_name ?? "";
    const client = new GitHubClient(repository, { fetch: fetchImpl, token: config.githubToken });
    const ref = env.GITHUB_SHA || (typeof payload.after === "string" ? payload.after : "");
    const repoFiles = githubRepoFiles(client, ref);
    const repoConfig = repository && config.githubToken ? await loadRepoConfig(repoFiles, config.configFile) : { areas: [], housekeeping: [], tests: [] };
    const context = { client, config, fetch: fetchImpl, repoConfig, repoFiles };
    const messages = eventName === "push" ? await buildPushMessages(normalizePushPayload(payload, env), context) : await buildActivityMessages(
      eventName,
      payload,
      context
    );
    if (messages.length === 0) {
      return;
    }
    const delivered = await sendDiscordMessages(config.discordWebhookUrl, messages, {
      fetch: fetchImpl,
      redactValues: [config.githubToken],
      threadId: config.threadId
    });
    for (const [index, message2] of delivered.entries()) {
      info(
        `Discord accepted message ${message2.id ?? "(no id)"}: Components V2, ${message2.components} components.`
      );
      if (message2.fellBackToWebhook) {
        warn(
          `Discord could not fetch the sender avatar ${messages[index]?.avatar_url} twice, so the card was posted as the webhook itself (its own name and avatar).`
        );
      } else if (message2.avatarFetched === false) {
        warn(
          `Discord could not fetch the sender avatar ${messages[index]?.avatar_url}; the message shows the default avatar.`
        );
      } else if (message2.avatarFetched) {
        info(`Sender avatar fetched by Discord: ${messages[index]?.avatar_url}`);
      }
    }
  } catch (error2) {
    const failOnError = config?.failOnError ?? shouldFailOnError(env);
    if (failOnError || !shouldWarnOnly(error2)) {
      setFailed(error2);
    } else {
      warn(error2 instanceof Error ? error2.message : String(error2));
      process.exitCode = 0;
    }
  }
}
async function buildPushMessages(event, context) {
  const { client, config, repoConfig } = context;
  const dependency = shouldSkipDependencyUpdate(event, {
    ignoredActors: config.ignoredActors,
    ignoredBranches: config.ignoredBranches
  });
  if (dependency.skip && config.dependencyUpdates === "silent") {
    info(`DaisyTracker skipped a dependency update: ${dependency.reason}.`);
    return [];
  }
  if (dependency.skip && config.dependencyUpdates === "compact") {
    return renderDependencySummary(event, config, dependency.reason);
  }
  if (event.deleted) {
    return renderRefDeleted(event, config);
  }
  const enrichment = await fetchPushEnrichment(event, {
    fetch: context.fetch,
    maxCommits: config.maxCommits,
    token: config.githubToken
  });
  const area = areaFor(
    repoConfig,
    enrichment.files.map((file) => ({
      changes: typeof file.additions === "number" ? file.additions + (file.deletions ?? 0) : void 0,
      path: file.path
    }))
  );
  const sender = senderOf(area ?? repoConfig.default);
  const pull = await pullDetails(pullFromCommits(event), client, Boolean(config.githubToken));
  return renderPush(event, enrichment, config, { area, pull, repoConfig, sender });
}
async function buildActivityMessages(eventName, payload, context) {
  const result = await buildActivityCard(eventName, payload, {
    client: context.config.githubToken ? context.client : void 0,
    config: context.config,
    repoConfig: context.repoConfig,
    repoFiles: context.repoFiles
  });
  if ("skip" in result) {
    info(`DaisyTracker skipped ${eventName}: ${result.skip}.`);
    return [];
  }
  return renderCard(result.card, context.config);
}
async function pullDetails(pull, client, hasToken) {
  if (!pull || !hasToken) return pull;
  try {
    const details = await client.pullRequest(pull.number);
    return {
      body: details.body ?? pull.body,
      number: pull.number,
      title: details.title ?? pull.title,
      url: details.html_url
    };
  } catch (error2) {
    warn(
      `Could not load #${pull.number}: ${error2 instanceof Error ? error2.message : String(error2)}`
    );
    return pull;
  }
}
function isActivityEvent(name) {
  return ACTIVITY_EVENTS.includes(name);
}
function setFailed(error2) {
  error(error2 instanceof Error ? error2.message : String(error2));
  process.exitCode = 1;
}

// src/index.ts
void run();
