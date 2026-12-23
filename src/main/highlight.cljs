(ns highlight
  "Syntax highlighting for the languages we write about: YAML, Bash and
   Clojure(Script)/Squint, plus the terminal output on the home page.
   One regex per language and no library, so it costs about a kilobyte
   and code is coloured before it is first shown.

   A language is an ordered list of rules [class pattern prefix]: the
   first that matches wins, and an optional prefix is context,
   coloured as punctuation. The last rule takes any other word whole, so nothing
   matches in the middle of one. No lookbehind: a browser without it
   would fail to load the site.")

(def ^:private languages
  {:yaml
   [["com" #"#.*"]
    ["key" #"\"(?:\\.|[^\"\\\n])*\"(?=:(?:\s|$))|'[^'\n]*'(?=:(?:\s|$))|[^\s#\"'\[\]{},&*!|>][^\s\[\]{},:]*(?=:(?:\s|$))"]
    ["str" #"\"(?:\\.|[^\"\\])*\"|'(?:''|[^'])*'"]
    ["num" #"(?:true|false|null|~|[+-]?\d[\d_.]*)(?=[\s,\]}]|$)"]
    ["kw" #"[&*!][^\s,\[\]{}]+|[|>][+-]?\d?(?=\s*$)|---(?=\s|$)"]
    ["pun" #"[\[\]{},]|[:-](?=\s|$)"]
    ["str" #"[^\s\[\]{},]+"]]

   :bash
   [["com" #"#.*"]
    ["str" #"\"(?:\\[^]|[^\"\\])*\"|'[^']*'"]
    ["pun" #"\\\n[ \t]*"]
    ["fn" #"(?!(?:if|then|elif|else|fi|for|in|while|until|do|done|case|esac|function)(?:[\s;]|$))[\w.@~+/-]+(?=[\s;|&)]|$)"
     #"(?:^|\|\|?|&&|;|\$\()[ \t]*"]
    ["kw" #"(?:if|then|elif|else|fi|for|in|while|until|do|done|case|esac|function)(?=[\s;]|$)"]
    ["num" #"--?[A-Za-z][\w-]*"]
    ["key" #"\$(?:\{[^}]*\}|\w+|[@#?$!*-])|[A-Za-z_]\w*(?==)|<[\w-]+>"]
    ["pun" #"[|&;()<>]+|\$\("]
    [nil #"\\.|[^\s\"'$|&;()<>\\]+"]]

   :clojure
   [["com" #";.*|#_"]
    ["str" #"#?\"(?:\\[^]|[^\"\\])*\""]
    ["num" #"\\(?:newline|space|tab|return|[^])|(?:true|false|nil|[+-]?\d[\w.]*)(?=[\s()\[\]{},;]|$)"]
    ["key" #"::?[^\s()\[\]{}\"@`~^;,]+"]
    ["kw" #"(?:ns|def(?:n-?|macro|class|method|multi|protocol|record|type|once|c)?|fn|let(?:fn)?|if(?:-let|-not|-some)?|when(?:-let|-not|-some)?|condp?|case|do|loop|recur|for|doseq|dotimes|try|catch|finally|throw|set!|and|or|not|(?:some|cond|as)?->>?)(?=[\s()\[\]{}]|$)"
     #"#?\("]
    ["fn" #"[^\s()\[\]{}\"@`~^;,:'#\d][^\s()\[\]{}\"@`~^;,]*" #"#?\("]
    ["kw" #"#[A-Za-z][\w.-]*"]
    ["pun" #"#?[()\[\]{}]"]
    [nil #"[^\s()\[\]{}\"@`~^;,]+"]]

   :output
   [["com" #"[A-Z]+(?: +[A-Z]+)+$" #"^"]
    ["str" #"(?:✓|Ready)(?=\s|$)"]
    ["num" #"v?\d[\d.]*s?(?=\s|$)"]
    [nil #"\S+"]]})

(def ^:private aliases
  {:yml "yaml" :sh "bash" :shell "bash" :zsh "bash"
   :clj "clojure" :cljs "clojure" :cljc "clojure" :edn "clojure"
   :clojurescript "clojure" :squint "clojure"})

(def ^:private compiled {})

(defn- language-regex
  "All of a language's rules as one regex, two groups to a rule: its
   prefix and its text. Built the first time the language is used."
  [lang]
  (or (get compiled lang)
      (let [re (js/RegExp.
                (.join (mapv (fn [[_ body prefix]]
                               (str "(" (if prefix (.-source prefix) "") ")(" (.-source body) ")"))
                             (get languages lang))
                       "|")
                "gm")]
        (aset compiled lang re)
        re)))

(defn escape-html [s]
  (-> s
      (.replaceAll "&" "&amp;")
      (.replaceAll "<" "&lt;")
      (.replaceAll ">" "&gt;")
      (.replaceAll "\"" "&quot;")))

(defn- span [cls text]
  (if (and cls (not= "" (.trim text)))
    (str "<span class=\"hl-" cls "\">" (escape-html text) "</span>")
    (escape-html text)))

(defn highlight
  "`code` as HTML, always escaped; coloured if we know the language."
  [code lang]
  (let [lang (.toLowerCase (or lang ""))
        lang (if (js/Object.hasOwn aliases lang) (get aliases lang) lang)]
    (if-not (js/Object.hasOwn languages lang)
      (escape-html code)
      (let [rules (get languages lang)
            out []
            end (atom 0)]
        (doseq [m (.matchAll code (language-regex lang))]
          (let [i (.findIndex rules (fn [_ i] (not (undefined? (aget m (+ 2 (* 2 i)))))))
                cls (first (get rules i))]
            (.push out
                   (escape-html (.slice code @end (.-index m)))
                   (span "pun" (aget m (+ 1 (* 2 i))))
                   (span cls (aget m (+ 2 (* 2 i)))))
            (reset! end (+ (.-index m) (.-length (aget m 0))))))
        (.push out (escape-html (.slice code @end)))
        (.join out "")))))
