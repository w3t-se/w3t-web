(ns webinar
  "The webinars: their countdown (shared with the home page) and the pages
   with the signup form. Every string comes from webinar.json, which holds
   one entry per language and which the server reads too, so a date or a
   label lives in one place.

   The Swedish webinar is /webinar and the English one /webinar/en. They
   are separate events on separate dates, each with its own mailing list
   and HubSpot properties, and each page links to the other."
  (:require ["solid-js" :refer [createSignal onMount onCleanup]]
            ["@solidjs/router" :refer [useLocation A]]
            ["@w3t-ab/sqeave" :as sqeave]
            ["./starfield.cljs" :refer [Starfield]]
            ["./source.cljs" :as source]
            ["./prefill.cljs" :as prefill]
            ["../../webinar.json$default" :as webinars])
  (:require-macros [sqeave :refer [defc]]))

(def ^:private default-webinar (first webinars))

(defn- by-path
  "The webinar a path belongs to; the Swedish one if the path is unknown."
  [path]
  (or (first (filter (fn [w] (= (:path w) path)) webinars)) default-webinar))

(defn- at
  "The webinar at a store index. The index arrives as a value or as a
   signal depending on how the entity was created, so handle both."
  [idx]
  (let [i (if (fn? idx) (idx) idx)]
    (or (nth webinars i) default-webinar)))

;; The home page is in English, so it advertises the English webinar.
;; Found by language rather than by position, so reordering webinar.json
;; cannot quietly put Swedish on an English page.
(def home-index
  (let [i (.findIndex webinars (fn [w] (= "en" (:lang w))))]
    (if (neg? i) 0 i)))
(def ^:private home-webinar (nth webinars home-index default-webinar))
(def short-title (:shortTitle home-webinar))
(def home-path (:path home-webinar))

(defn- pad [n] (.padStart (str n) 2 "0"))

(defn- remaining [start now]
  (let [s (if start
            (js/Math.max 0 (js/Math.floor (/ (- (.getTime (js/Date. start)) now) 1000)))
            0)]
    [(pad (js/Math.floor (/ s 86400)))
     (pad (js/Math.floor (/ (mod s 86400) 3600)))
     (pad (js/Math.floor (/ (mod s 3600) 60)))
     (pad (mod s 60))]))

(defn- short-date
  "Day and month only, written in the webinar's own language: the label on
   the language switch, where the full sentence would not fit."
  [w]
  (if (:start w)
    (.toLocaleDateString (js/Date. (:start w)) (:locale w)
                         {:day "numeric" :month "short" :timeZone "Europe/Stockholm"})
    (:tbd (:ui w))))

(defn format-start
  "The start, written for the webinar's own language."
  [start w]
  (str (.toLocaleString (js/Date. start) (:locale w)
                        {:weekday "long" :day "numeric" :month "long" :year "numeric"
                         :hour "2-digit" :minute "2-digit" :timeZone "Europe/Stockholm"})
       ", " (:tz (:ui w))))

;; Each webinar is its own entity: [:webinar/id 0] is the Swedish one,
;; [:webinar/id 1] the English. The home page reads entity 0, so it and
;; /webinar always agree.
(defc Countdown [this {:webinar/keys [id start] :or {id 0 start nil}}]
  (let [[now set-now] (createSignal (js/Date.now))
        w (at id)
        u (:ui w)]
    (onMount
     (fn []
       (when-not (start)
         (sqeave/set! this :webinar/start (:start w)))
       (let [iv (js/setInterval #(set-now (js/Date.now)) 1000)]
         (onCleanup #(js/clearInterval iv)))))
    #jsx [:<>
          [:div {:class "countdown" :aria-label (:tbd u)}
           [:div {} [:b {} (nth (remaining (start) (now)) 0)] [:small {} (:days u)]]
           [:div {} [:b {} (nth (remaining (start) (now)) 1)] [:small {} (:hours u)]]
           [:div {} [:b {} (nth (remaining (start) (now)) 2)] [:small {} (:minutes u)]]
           [:div {} [:b {} (nth (remaining (start) (now)) 3)] [:small {} (:seconds u)]]]
          [:p {:class "countdown-note"}
           (if (start) (format-start (start) w) (:tbd u))]]))

;; --- Signup form -------------------------------------------------------------

(defn- hubspot-utk
  "The HubSpot tracking cookie, if the tracking code has set it (only
   after the visitor accepts cookies). Lets HubSpot tie the signup to the
   pages they read before it."
  []
  (or (some (fn [c] (let [[k v] (.split (.trim c) "=")] (when (= k "hubspotutk") v)))
            (.split js/document.cookie ";"))
      ""))

(defn- post-signup [body f lang]
  ;; The language rides in the URL so that an error raised before the
  ;; body is read still comes back in the right one.
  (-> (js/fetch (str "/api/webinar/signup?lang=" lang)
                {:method "POST"
                 :headers {"Content-Type" "application/json"}
                 :body (js/JSON.stringify body)})
      (.then (fn [res]
               (-> (.json res)
                   (.catch (fn [_] {}))
                   (.then (fn [data]
                            (if (.-ok res)
                              {:ok true}
                              {:ok false :error (or (:error data) (:errorGeneric (f)))}))))))
      (.catch (fn [_] {:ok false :error (:errorNetwork (f))}))))

(defn SignupForm []
  ;; The form belongs to whichever webinar page it is on, so it reads the
  ;; route rather than taking the webinar as a prop: the first argument a
  ;; Solid component gets is props, not what we pass in that position.
  (let [loc (useLocation)
        w (fn [] (by-path (.-pathname loc)))
        f (fn [] (:form (w)))
        known (prefill/current)
        invited (prefill/named?)
        [name set-name] (createSignal (:name known))
        [email set-email] (createSignal (:email known))
        [company set-company] (createSignal (:company known))
        [role set-role] (createSignal (:role known))
        [consent set-consent] (createSignal false)
        ;; An invited visitor already has their details; show them as a
        ;; line they can open rather than as fields they must scroll past.
        [editing set-editing] (createSignal (not invited))
        [website set-website] (createSignal "")
        [status set-status] (createSignal "idle")
        [error set-error] (createSignal "")
        submit (fn [e]
                 (.preventDefault e)
                 (set-status "sending")
                 (set-error "")
                 (-> (post-signup {:name (name) :email (email) :company (company) :role (role)
                                   :consent (consent) :website (website) :webinar (:id (w))
                                   :src (source/current) :hutk (hubspot-utk)} (f) (:lang (w)))
                     (.then (fn [r]
                              (if (:ok r)
                                (set-status "done")
                                (do (set-error (:error r)) (set-status "idle")))))))]
    #jsx [:div {:class "signup"}
          (if (= (status) "done")
            #jsx [:div {:class "signup-done" :role "status"}
                  [:h3 {} (:doneTitle (f))]
                  [:p {} (:doneBefore (f)) [:b {} (email)] (:doneAfter (f))]]
            #jsx [:form {:onSubmit submit :novalidate true}
                  [:h3 {} (if invited (str (:heading (f)) ", " (prefill/first-name)) (:heading (f)))]
                  [:p {:class "form-note"} (if invited (:noteInvited (f)) (:note (f)))]
                  [:label {:for "su-email"} (:email (f))]
                  [:input {:id "su-email" :name "email" :type "email" :autocomplete "email" :required true
                           :autofocus invited :placeholder (:emailPlaceholder (f))
                           :value (email) :onInput #(set-email (.. % -target -value))}]
                  (if (editing)
                    #jsx [:<>
                          [:label {:for "su-name"} (:name (f))]
                          [:input {:id "su-name" :name "name" :autocomplete "name" :required true
                                   :value (name) :onInput #(set-name (.. % -target -value))}]
                          [:div {:class "row2"}
                           [:div {}
                            [:label {:for "su-company"} (:company (f)) " " [:span {:class "opt"} (:optional (f))]]
                            [:input {:id "su-company" :name "company" :autocomplete "organization"
                                     :value (company) :onInput #(set-company (.. % -target -value))}]]
                           [:div {}
                            [:label {:for "su-role"} (:role (f)) " " [:span {:class "opt"} (:optional (f))]]
                            [:input {:id "su-role" :name "role" :autocomplete "organization-title"
                                     :value (role) :onInput #(set-role (.. % -target -value))}]]]]
                    #jsx [:p {:class "signup-who"}
                          [:span {} (name) (when (not= "" (company)) (str " · " (company)))]
                          [:button {:type "button" :class "linkish" :onClick #(set-editing true)}
                           (:notYou (f))]])
                  [:div {:class "hp" :aria-hidden "true"}
                   [:label {:for "su-website"} "Website"]
                   [:input {:id "su-website" :name "website" :tabindex "-1" :autocomplete "off"
                            :value (website) :onInput #(set-website (.. % -target -value))}]]
                  [:label {:class "check" :for "su-consent"}
                   [:input {:id "su-consent" :type "checkbox" :checked (consent)
                            :onChange (fn [e] (set-consent (.. e -target -checked)) (set-error ""))}]
                   [:span {} (:consent (f))]]
                  (when (not= "" (error))
                    #jsx [:p {:class "form-error" :role "alert"} (error)])
                  [:button {:class "btn btn-signal" :type "submit" :disabled (= (status) "sending")}
                   (if (= (status) "sending") (:submitting (f)) (:submit (f)))]])]))

;; --- The page ------------------------------------------------------------------

(defn WebinarPage []
  (let [loc (useLocation)
        w (fn [] (by-path (.-pathname loc)))
        idx (fn [] (if (= "en" (:lang (w))) 1 0))]
    #jsx [:section {:class "hero page-hero webinar-hero"}
          [Starfield]
          [:div {:class "wrap webinar-top"}
           [:div {:class "webinar-intro"}
            [:span {:class "pill"} (:pill (:ui (w)))]
            [:h1 {:class "page-title"} (:title (w))]
            [:p {:class "lead"} (:summary (w))]
            [:div {:class "lang-switch" :role "group"
                   :aria-label (:langSwitch (:ui (w)))}
             [:span {:class "lang-switch-label"} (:langSwitch (:ui (w)))]
             [:div {:class "lang-opts"}
              (mapv (fn [x]
                      (let [on (= (:path x) (:path (w)))]
                        #jsx [A {:href (:path x)
                                 :class (if on "lang-opt lang-opt-on" "lang-opt")
                                 :aria-current (if on "page" nil)}
                              [:span {:class "lang-opt-name"} (:langName x)]
                              [:span {:class "lang-opt-date"} (short-date x)]]))
                    webinars)]]]
           [:div {:class "webinar-form"} [SignupForm]]
           [:div {:class "webinar-when"} [Countdown {:ident [:webinar/id (idx)]}]]
           [:div {:class "webinar-agenda"}
            [:h2 {} (:agendaTitle (:ui (w)))]
            [:ul {:class "agenda"}
             (mapv (fn [[t d]] #jsx [:li {} [:b {} t] [:span {} d]]) (:agenda (w)))]
            [:p {:class "form-note"} (:audience (w))]
            [:h2 {:class "webinar-needs-title"} (:title (:requirements (w)))]
            [:ul {:class "agenda needs"}
             (mapv (fn [[t d]] #jsx [:li {} [:b {} t] [:span {} d]])
                   (:items (:requirements (w))))]
            [:p {:class "form-note needs-note"} (:note (:requirements (w)))]]]]))
