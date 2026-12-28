(ns prefill
  "Who the visitor is, when the link already said so. An invitation can
   carry the person's name in the URL so the form arrives filled in and
   only the email is left to type:

     /webinar?fn=Daniel&ln=Hermansson&co=W3T&src=li-invite-a

   Accepted, longest name first: name (or fn/first/firstname plus
   ln/last/lastname), email, company (or co), role (or title).

   Kept for the session like the ?src= tag, so it survives a click from
   the home page to /webinar, and so a link someone opens twice still
   behaves. Nothing here is trusted: the server validates every field
   again, and the visitor sees and can change all of it.")

(def ^:private storage-key "w3t-prefill")
(def ^:private state {:name "" :email "" :company "" :role ""})

(defn- clean
  "One field from the URL: no control characters, no runaway length."
  [v]
  (-> (or v "")
      (.replace (js/RegExp. "[\\u0000-\\u001f\\u007f]" "g") " ")
      (.replace (js/RegExp. "\\s+" "g") " ")
      (.trim)
      (.slice 0 120)))

(defn- param
  "The first of these query parameters that holds anything."
  [q names]
  (or (some (fn [n] (let [v (clean (.get q n))] (when (not= "" v) v))) names) ""))

(defn- from-url [q]
  (let [full (param q ["name"])
        given (param q ["fn" "first" "firstname"])
        family (param q ["ln" "last" "lastname"])]
    {:name (if (not= "" full) full (.trim (str given " " family)))
     :email (param q ["email"])
     :company (param q ["company" "co"])
     :role (param q ["role" "title"])}))

(defn- put! [m]
  (aset state :name (clean (:name m)))
  (aset state :email (clean (:email m)))
  (aset state :company (clean (:company m)))
  (aset state :role (clean (:role m))))

(defn- anything? [m]
  (not= "" (str (:name m) (:email m) (:company m) (:role m))))

(defn capture!
  "Call once at startup. Values in the URL win over stored ones."
  []
  (let [url (from-url (js/URLSearchParams. js/window.location.search))]
    (put! url)
    (try
      (if (anything? url)
        (.setItem js/sessionStorage storage-key (js/JSON.stringify url))
        (when-let [stored (.getItem js/sessionStorage storage-key)]
          (put! (js/JSON.parse stored))))
      (catch :default _ nil))))

(defn current [] state)

(defn named?
  "Whether we already know who they are, so the form can say so and ask
   only for the email."
  []
  (not= "" (:name state)))

(defn first-name []
  (first (.split (:name state) " ")))
