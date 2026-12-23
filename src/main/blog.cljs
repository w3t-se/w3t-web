(ns blog
  "The blog: /blog lists the posts, /blog/:slug shows one. The list is
   resources/public/blogs/index.json, which the server reads too for
   each post's head and the sitemap; each post's text is the Markdown
   file next to it, fetched when the post is opened."
  (:require ["solid-js" :refer [createResource createEffect]]
            ["@solidjs/router" :refer [A useParams]]
            ["marked" :refer [marked]]
            ["./highlight.cljs" :refer [highlight]]
            ["../../resources/public/blogs/index.json$default" :as posts]))

(defn- format-date [d]
  (.toLocaleDateString (js/Date. d) "en-GB" {:day "numeric" :month "long" :year "numeric"}))

(defn- find-post [slug]
  (some (fn [p] (when (= slug (:slug p)) p)) posts))

(.use marked
      {:renderer
       {:code (fn [{:keys [text lang]}]
                (str "<pre><code>" (highlight text (first (.split (or lang "") " "))) "</code></pre>\n"))}})

(defn- fetch-post
  "The post's Markdown as HTML. Posts are our own files, so the HTML is
   trusted."
  [slug]
  (-> (js/fetch (str "/blogs/" slug ".md"))
      (.then (fn [r] (if (.-ok r) (.text r) (throw (js/Error. (str "No post " slug))))))
      (.then (fn [md] (.parse marked md)))))

(defn BlogIndex []
  #jsx [:section {:class "band blog"}
        [:div {:class "wrap"}
         [:div {:class "center"}
          [:span {:class "pill"} "Blog"]
          [:h1 {:class "page-title"} "Notes from the work"]
          [:p {:class "lead"} "What we have built, what we have learned and what we are working on."]]
         [:div {:class "posts"}
          (mapv (fn [p]
                  #jsx [A {:class "post-card" :href (str "/blog/" (:slug p))}
                        [:span {:class "who"} (:tag p) " · " (format-date (:date p))]
                        [:h2 {} (:title p)]
                        [:p {} (:summary p)]
                        [:span {:class "more"} "Read the post →"]])
                posts)]]])

(defn- PostBody [{:keys [post]}]
  (let [[html] (createResource (fn [] (:slug post)) fetch-post)]
    #jsx [:<>
          (when (.-error html)
            #jsx [:p {:class "form-error"} "This post couldn't be loaded. Try reloading the page."])
          [:div {:class "prose" :innerHTML (or (html) "")}]]))

(defn BlogPost []
  (let [params (useParams)
        post (fn [] (find-post (:slug params)))]
    (createEffect
     (fn [] (set! js/document.title (if-let [p (post)] (str (:title p) " | W3T blog") "Page not found | W3T"))))
    #jsx [:section {:class "band blog"}
          [:div {:class "wrap"}
           (if-let [p (post)]
             #jsx [:article {:class "post"}
                   [A {:class "back" :href "/blog"} "← All posts"]
                   [:span {:class "who"} (:tag p) " · " (format-date (:date p))]
                   [:h1 {:class "page-title"} (:title p)]
                   [:p {:class "lead left"} (:summary p)]
                   [PostBody {:post p}]]
             #jsx [:div {:class "center"}
                   [:h1 {:class "page-title"} "Post not found"]
                   [:p {:class "lead"} "That post doesn't exist."]
                   [A {:class "btn btn-accent" :href "/blog"} "All posts"]])]]))
