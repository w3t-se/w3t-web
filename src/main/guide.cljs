(ns guide
  "The guides: /guides lists them, /guides/:slug shows one. The list is
   resources/public/guides/index.json, which the server reads too for
   each guide's head and the sitemap; each guide's text is the Markdown
   file next to it, fetched when the guide is opened, and the same
   Markdown is what scripts/build-guides.mjs renders into the PDF."
  (:require ["solid-js" :refer [createResource createEffect]]
            ["@solidjs/router" :refer [A useParams]]
            ["marked" :refer [marked]]
            ["./config.cljs" :as config]
            ["../../resources/public/guides/index.json$default" :as guides]))

(defn- find-guide [slug]
  (some (fn [g] (when (= slug (:slug g)) g)) guides))

(defn- pdf-href [g] (str "/guides/" (:slug g) ".pdf"))

(defn- fetch-guide
  "The guide's Markdown as HTML. Guides are our own files, so the HTML
   is trusted."
  [slug]
  (-> (js/fetch (str "/guides/" slug ".md"))
      (.then (fn [r] (if (.-ok r) (.text r) (throw (js/Error. (str "No guide " slug))))))
      (.then (fn [md] (.parse marked md)))))

(defn- Arrow []
  #jsx [:svg {:viewBox "0 0 12 12" :fill "none" :stroke "currentColor" :stroke-width "1.8" :aria-hidden "true"}
        [:path {:d "M3 9l6-6M4 3h5v5"}]])

(defn- Download []
  #jsx [:svg {:viewBox "0 0 14 14" :fill "none" :stroke "currentColor" :stroke-width "1.6" :aria-hidden "true"}
        [:path {:d "M7 1v8M3.5 6L7 9.5 10.5 6M2 12h10"}]])

(defn GuideIndex []
  #jsx [:section {:class "band blog"}
        [:div {:class "wrap"}
         [:div {:class "center"}
          [:span {:class "pill"} "Guides"]
          [:h1 {:class "page-title"} "Guides worth keeping"]
          [:p {:class "lead"} "Practical, vendor-neutral writing for people who have to buy, specify or run a platform. Free to read, free to copy."]]
         [:div {:class "posts"}
          (mapv (fn [g]
                  #jsx [A {:class "post-card" :href (str "/guides/" (:slug g))}
                        [:span {:class "who"} (:tag g) " · " (:langName g) " · " (:pages g) " pages"]
                        [:h2 {} (:title g)]
                        [:p {} (:summary g)]
                        [:span {:class "more"} "Read it →"]])
                guides)]]])

(defn- GuideBody [{:keys [g]}]
  (let [[html] (createResource (fn [] (:slug g)) fetch-guide)]
    #jsx [:<>
          (when (.-error html)
            #jsx [:p {:class "form-error"} "This guide couldn't be loaded. Try reloading the page."])
          [:div {:class "prose guide-prose" :innerHTML (or (html) "")}]]))

(defn- GuideGet [{:keys [g]}]
  #jsx [:div {:class "guide-get"}
        [:div {:class "guide-get-text"}
         [:h3 {} (if (= "sv" (:lang g)) "Ta med dig guiden" "Take the guide with you")]
         [:p {} (if (= "sv" (:lang g))
                  "Hela guiden som PDF, i A4, redo att skicka vidare eller skriva ut. Ingen registrering."
                  "The whole guide as a PDF, A4, ready to forward or print. No sign-up.")]]
        [:div {:class "guide-get-actions"}
         [:a {:class "btn btn-accent" :href (pdf-href g) :download ""}
          (if (= "sv" (:lang g)) "Ladda ner PDF" "Download the PDF") [Download]]
         [A {:class "btn btn-ghost" :href "/book"}
          (if (= "sv" (:lang g)) "Boka ett samtal" "Book a call") [Arrow]]]])

(defn GuidePage []
  (let [params (useParams)
        g (fn [] (find-guide (:slug params)))]
    (createEffect
     (fn [] (set! js/document.title
                  (if-let [x (g)] (str (:title x) " | W3T") "Page not found | W3T"))))
    #jsx [:section {:class "band blog"}
          [:div {:class "wrap"}
           (if-let [x (g)]
             #jsx [:article {:class "post guide"}
                   [A {:class "back" :href "/guides"} "← All guides"]
                   [:span {:class "who"} (:tag x) " · " (:pages x) " pages"]
                   [:h1 {:class "page-title"} (:title x)]
                   [:p {:class "lead left"} (:subtitle x)]
                   (when-let [other (find-guide (:alt x))]
                     #jsx [:p {:class "guide-lang"}
                           (if (= "sv" (:lang x)) "Finns även på " "Also available in ")
                           [A {:href (str "/guides/" (:slug other))} (:langName other)]])
                   [GuideGet {:g x}]
                   [GuideBody {:g x}]
                   [GuideGet {:g x}]
                   [:p {:class "form-note"}
                    (if (= "sv" (:lang x))
                      "Frågor om er egen avgränsning? Hör av er till "
                      "Questions about your own scope? Write to ")
                    [:a {:href (str "mailto:" config/email)} config/email] "."]]
             #jsx [:div {:class "center"}
                   [:h1 {:class "page-title"} "Guide not found"]
                   [:p {:class "lead"} "That guide doesn't exist."]
                   [A {:class "btn btn-accent" :href "/guides"} "All guides"]])]]))
