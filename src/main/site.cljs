(ns site
  "The shared layout and the home page."
  (:require ["solid-js" :refer [createEffect]]
            ["@solidjs/router" :refer [A useLocation]]
            ["./typewriter.cljs" :refer [Typewriter]]
            ["./starfield.cljs" :refer [Starfield]]
            ["./webinar.cljs" :refer [Countdown short-title home-index home-path]]
            ["./highlight.cljs" :refer [highlight]]
            ["./config.cljs" :as config]
            ["../../resources/public/guides/index.json$default" :as guides]))

(defn Arrow []
  #jsx [:svg {:viewBox "0 0 12 12" :fill "none" :stroke "currentColor" :stroke-width "1.8" :aria-hidden "true"}
        [:path {:d "M3 9l6-6M4 3h5v5"}]])

(defn W8sMark
  "The w8s.cloud mark: a hub cube wired to three cluster cubes.

   The paths are the ones w8s.cloud serves itself, copied from the mark on
   docs.w8s.cloud (its header component and its favicon.svg, which carry the
   same geometry), so this is the real logo rather than an impression of it.
   Strokes are currentColor, so the colour comes from CSS. If the mark ever
   changes over there, it has to be copied again here."
  []
  #jsx [:svg {:class "w8s-mark" :viewBox "0 0 24 24" :fill "none"
              :stroke "currentColor" :stroke-width "1.4"
              :stroke-linecap "round" :stroke-linejoin "round"
              :aria-hidden "true"}
        [:line {:x1 "12" :y1 "12" :x2 "12" :y2 "3"}]
        [:line {:x1 "12" :y1 "12" :x2 "19.79" :y2 "16.5"}]
        [:line {:x1 "12" :y1 "12" :x2 "4.21" :y2 "16.5"}]
        [:path {:d "M12 7 L16.33 9.5 L16.33 14.5 L12 17 L7.67 14.5 L7.67 9.5 Z M12 12 L16.33 9.5 M12 12 L12 17 M12 12 L7.67 9.5"}]
        [:path {:d "M12 0.1 L14.51 1.55 L14.51 4.45 L12 5.9 L9.49 4.45 L9.49 1.55 Z M12 3 L14.51 1.55 M12 3 L12 5.9 M12 3 L9.49 1.55"}]
        [:path {:d "M19.79 13.6 L22.3 15.05 L22.3 17.95 L19.79 19.4 L17.28 17.95 L17.28 15.05 Z M19.79 16.5 L22.3 15.05 M19.79 16.5 L19.79 19.4 M19.79 16.5 L17.28 15.05"}]
        [:path {:d "M4.21 13.6 L6.72 15.05 L6.72 17.95 L4.21 19.4 L1.7 17.95 L1.7 15.05 Z M4.21 16.5 L6.72 15.05 M4.21 16.5 L4.21 19.4 M4.21 16.5 L1.7 15.05"}]])

(defn W8sLogo
  "Mark and wordmark together, written the way w8s.cloud writes it: the
   name solid and the domain dimmed. The text is real text, so the link
   still reads as \"w8s.cloud\" to a screen reader and the mark stays
   decorative."
  []
  #jsx [:span {:class "w8s-logo"}
        [W8sMark]
        [:span {:class "w8s-word"} "w8s" [:span {} ".cloud"]]])

(defn Header
  "The nav. Webinar points at the English page, because the rest of this
   header is English. /webinar is the Swedish one and stays where it is:
   the invite links already sent to the Swedish list point there, and
   moving it would land them on the wrong language and the wrong date.
   The item is marked current on either page, so the Swedish one does not
   look like somewhere else on the site."
  []
  (let [loc (useLocation)]
    #jsx [:header {}
          [:div {:class "wrap nav"}
           [A {:class "logo" :href "/" :aria-label "W3T home"} "W3T"]
           [:ul {}
            [:li {:class "hide-sm"} [A {:href "/#services"} "Services"]]
            [:li {:class "hide-sm"}
             [A {:href "/webinar/en"
                 :class (if (.startsWith (.-pathname loc) "/webinar") "nav-current" "")}
              "Webinar"]]
            [:li {:class "hide-sm"} [A {:href "/guides" :activeClass "nav-current"} "Guides"]]
            [:li {:class "hide-sm"} [A {:href "/blog" :activeClass "nav-current"} "Blog"]]
            [:li {:class "hide-sm"}
             [:a {:class "w8s-link" :href "https://w8s.cloud" :target "_blank" :rel "noopener"} [W8sLogo]]]
            [:li {} [A {:class "btn btn-accent" :href "/book"} "Book a call"]]]]]))

;; --- Hero --------------------------------------------------------------------

(defn Hero []
  #jsx [:section {:class "hero"}
        [Starfield]
        [:div {:class "wrap hero-inner"}
         [:h1 {}
          [:span {} "Your "]
          [Typewriter {:class "typed-line"
                       :words ["Kubernetes" "DevOps" "Operations"]
                       :label "Kubernetes, DevOps and Operations"}]
          [:span {} "partner"]]
         [:div {:class "ctas"}
          [A {:class "btn btn-accent" :href "/book"} "Get in touch" [Arrow]]
          [A {:class "btn btn-ghost" :href "/#services"} "View services"]]
         [Countdown {:ident [:webinar/id home-index]}]
         [A {:class "btn btn-signal" :href home-path} (str "Webinar Signup: " short-title) [Arrow]]]])

(defn Trust []
  (let [names ["Länsförsäkringar" "KEYFACTOR" "SMHI" "agronod"]]
    #jsx [:section {:class "trust"}
          [:div {:class "wrap"}
           [:p {} "Businesses who already trust us"]
           [:div {:class "marquee" :aria-label (.join names ", ")}
            [:div {:class "track" :aria-hidden "true"}
             (mapv (fn [n] #jsx [:span {} n]) (vec (concat names names)))]]]]))

;; --- Services ----------------------------------------------------------------

(def services
  [{:tag "Kubernetes"
    :title "The base of any modern IT stack"
    :body ["Deploy Kubernetes at speed and manage your platforms across any environment, using your current container platform or one of our enterprise partner solutions."]
    :chips ["Bare metal" "VMware exit" "OpenShift"]
    :panel-title "kubectl get nodes"
    :lang "output"
    :panel ["NAME        STATUS   ROLES           VERSION"
            "metal-01    Ready    control-plane   v1.33.4"
            "metal-02    Ready    control-plane   v1.33.4"
            "metal-03    Ready    control-plane   v1.33.4"
            "metal-04    Ready    <none>          v1.33.4"
            "metal-05    Ready    <none>          v1.33.4"]}
   {:tag "DevSecOps"
    :title "From code to deployment, standardized"
    :body ["We have long-standing experience building efficient software factories that bridge technology and teams, and adapting the development process to your organization."]
    :chips ["GitOps" "Policy as code" "Supply chain"]
    :panel-title "pipeline · main · 4f2a91c"
    :lang "output"
    :panel ["✓ 10-test.sh        unit tests      38s"
            "✓ 20-scan.sh        image scan      12s"
            "✓ 30-build.sh       build image     54s"
            "✓ 40-deploy.sh      helm upgrade    9s"
            ""
            "deployed w3t-web @ 4f2a91c"]}
   {:tag "Automation"
    :title "AI-powered automation"
    :body ["Train and deploy your models, and your integrations across your data."
           "Data needs to flow efficiently and securely, and be accessible in the right place at the right time."]
    :chips ["Data pipelines" "Model serving" "Integrations"]
    :panel-title "flow.yaml"
    :lang "yaml"
    :panel ["source:  erp.orders        # every 5 min"
            "steps:"
            "  - clean: drop-pii"
            "  - enrich: customer-360"
            "  - score: churn-model:v7"
            "sink:    warehouse.orders_scored"]}
   {:tag "Consultants"
    :title "Certified Kubernetes engineers, when you need them"
    :body ["Hiring a platform engineer takes months. Through our vetted partner network we have access to certified Kubernetes consultants who can join your team while you recruit, or for as long as you need them."
           "We vet every consultant ourselves, and we stay involved for the whole assignment."]
    :chips ["Platform engineering" "Certified Kubernetes" "Vetted by W3T"]
    :panel-title "request.yaml"
    :lang "yaml"
    :panel ["role:      senior platform engineer"
            "stack:     kubernetes, gitops, terraform"
            "location:  stockholm · hybrid"
            "start:     as soon as possible"
            ""
            "→ vetted profiles from our partner network"]}])

(defn Service [{:keys [s flip]}]
  #jsx [:div {:class (if flip "svc flip" "svc")}
        [:figure {:class "panel" :aria-hidden "true"}
         [:figcaption {} (:panel-title s)]
         [:pre {:innerHTML (highlight (.join (:panel s) "\n") (:lang s))}]]
        [:div {:class "svc-text"}
         [:span {:class "pill"} (:tag s)]
         [:h3 {} (:title s)]
         (mapv (fn [p] #jsx [:p {} p]) (:body s))
         [:ul {:class "chips"}
          (mapv (fn [c] #jsx [:li {} c]) (:chips s))]]])

(defn Services []
  #jsx [:section {:class "band" :id "services"}
        [:div {:class "wrap"}
         [:div {:class "center"}
          [:span {:class "pill"} "Our Services"]
          [:h2 {} "We develop IT Solutions for any and all business needs"]
          [:p {:class "lead"} "We co-develop and deploy solutions within all IT areas, from the platform all the way to development and data analysis."]]
         [:div {:class "svcs"}
          (vec (map-indexed (fn [i s] #jsx [Service {:s s :flip (odd? i)}]) services))]]])

;; --- w8s.cloud -----------------------------------------------------------

(def w8s-install
  ["helm upgrade --install w8s-agent \\"
   "  oci://oci.w8s.cloud/charts/w8s-agent \\"
   "  --set joinToken.value=<token>"])

(def w8s-points
  [{:title "One Helm command per cluster"
    :body "The agent dials out to the hub. Nothing dials in, so no inbound port is opened and the cluster can sit behind NAT. A managed cluster, k3s on a VPS and kind on a laptop all connect the same way, and w8s never asks for credentials to your cloud account."}
   {:title "A standard HTTPRoute becomes a public hostname"
    :body "There is no custom resource to learn. Annotate a normal Gateway API HTTPRoute and the hub gives it a hostname and a tunnel, serving your Service over HTTPS. The same manifest still works without w8s."}
   {:title "Services across clusters, builds in your own"
    :body "A ServiceExport makes a Service reachable by name from your other clusters, encrypted end to end. Pipelines are plain scripts that run inside your cluster, not on our machines — this site is built and deployed that way."}
   {:title "Straight answers about what it may do"
    :body "The agent runs with the permission profile you choose at install. Whatever the profile, it never writes RBAC, CRDs or webhooks and never touches kube-system, and every request the hub makes of it is recorded in a ConfigMap you can read."}])

(defn W8s
  "Our own product, as a band on the home page. The claims here are the
   ones in /blog/w8s-cloud; keep the two in step."
  []
  #jsx [:section {:class "band" :id "w8s"}
        [:div {:class "wrap"}
         [:div {:class "center"}
          [:span {:class "pill"} "Our product"]
          [:a {:class "w8s-lockup" :href "https://w8s.cloud" :target "_blank" :rel "noopener"}
           [W8sLogo]]
          [:h2 {} "One Mission Control for all your clusters"]
          [:p {:class "lead"} "Most teams we work with don't have one Kubernetes cluster. w8s.cloud connects the ones you already run — with no VPN, no open ports and no cloud credentials handed over."]]
         [:figure {:class "panel w8s-panel"}
          [:figcaption {} "connect a cluster"]
          [:pre {:innerHTML (highlight (.join w8s-install "\n") "bash")}]]
         [:ul {:class "w8s-points"}
          (mapv (fn [p] #jsx [:li {}
                              [:h3 {} (:title p)]
                              [:p {} (:body p)]])
                w8s-points)]
         [:div {:class "guide-cta"}
          [:a {:class "btn btn-accent" :href "https://w8s.cloud" :target "_blank" :rel "noopener"}
           "Visit w8s.cloud" [Arrow]]
          [A {:class "btn btn-ghost" :href "/blog/w8s-cloud"} "How it works"]]
         [:p {:class "w8s-note center-text"} "The Tadpole plan is free: two clusters, public routes, CI and GitOps."]]])

;; --- Work and contact --------------------------------------------------

(def work
  [{:who "Länsförsäkringar" :title "Containerizing a core insurance platform"
    :body "Moved a legacy application onto containers and Kubernetes, so releases became routine instead of events."
    :href "/blog/lf"}
   {:who "PrimeKey / Keyfactor" :title "A software factory for PKI products"
    :body "CI with Jenkins, packaging with Helm, and a release flow the whole team could run."
    :href "/blog/primekey"}
   {:who "Agronod" :title "Data sovereignty by design"
    :body "A secure platform for agricultural data, built around who owns the data and where it may go."
    :href "/blog/agronod"}
   {:who "Open source" :title "Sqeave"
    :body "Our SolidJS and squint-cljs framework. This site is built with it."
    :href "/blog/sqeave"}
   {:who "w8s.cloud" :title "One Mission Control for all your clusters"
    :body "Our product: connect the Kubernetes clusters you already run, publish routes and build in your own cluster."
    :href "/blog/w8s-cloud"}
   {:who "Blog" :title "All posts"
    :body "Case studies, products and what we are working on."
    :href "/blog"}])

(defn Work []
  #jsx [:section {:class "band" :id "work"}
        [:div {:class "wrap"}
         [:div {:class "center"}
          [:span {:class "pill"} "Work"]
          [:h2 {} "What we have built"]]
         [:div {:class "work"}
          (mapv (fn [w] #jsx [A {:class "work-card" :href (:href w)}
                              [:span {:class "who"} (:who w)]
                              [:h3 {} (:title w)]
                              [:p {} (:body w)]
                              [:span {:class "more"} "Read more →"]])
                work)]]])

(defn Guides
  "The guides, as a band on the home page: the English one leads, and
   the others are offered as languages of the same guide."
  []
  (let [lead (first guides)
        others (filter (fn [g] (not= (:slug g) (:slug lead))) guides)]
    #jsx [:section {:class "band" :id "guides"}
          [:div {:class "wrap"}
           [:div {:class "center"}
            [:span {:class "pill"} "Guide"]
            [:h2 {} (:title lead)]
            [:p {:class "lead"} (:summary lead)]]
           [:div {:class "guide-cta"}
            [A {:class "btn btn-accent" :href (str "/guides/" (:slug lead))} "Read the guide" [Arrow]]
            [:a {:class "btn btn-ghost" :href (str "/guides/" (:slug lead) ".pdf") :download ""}
             (str "Download the PDF · " (:pages lead) " pages")]]
           (when (seq others)
             #jsx [:p {:class "guide-lang center-text"}
                   "Also available in "
                   (vec (map-indexed
                         (fn [i g]
                           #jsx [:<>
                                 (when (pos? i) ", ")
                                 [A {:href (str "/guides/" (:slug g))} (:langName g)]])
                         (vec others)))
                   "."])]]))

(defn Contact []
  #jsx [:section {:class "band" :id "contact"}
        [:div {:class "wrap center"}
         [:h2 {} "Talk to an engineer"]
         [:p {:class "lead"} "Tell us where you are today. We'll tell you what the first month looks like."]
         [A {:class "btn btn-accent" :href "/book"} "Book a call" [Arrow]]
         [:p {:class "contact-lines"}
          [:a {:href (str "mailto:" config/email)} config/email]]]])

(def ^:private linkedin "https://www.linkedin.com/company/80320606")

(defn Footer
  "The year is read from the clock rather than written in: the footer said
   2026 on the first day of 2027."
  []
  #jsx [:footer {}
        [:div {:class "wrap"}
         [:span {} (str "© " (.getFullYear (js/Date.)) " W3T AB")]
         [:span {:class "footer-links"}
          [A {:href "/guides"} "Guides"]
          [A {:href "/blog"} "Blog"]
          [:a {:href "https://w8s.cloud" :target "_blank" :rel "noopener"} "w8s.cloud"]
          [:a {:href linkedin :target "_blank" :rel "noopener"} "LinkedIn"]
          [:a {:href "https://github.com/w3t-se" :target "_blank" :rel "noopener"} "GitHub"]]]])

(defn Home []
  #jsx [:<>
        [Hero]
        [Trust]
        [Services]
        [W8s]
        [Work]
        [Guides]
        [Contact]])

(defn- scroll-to-hash
  "After a route change, show the section the link named (/#services),
   or the top of the page."
  [hash]
  (js/requestAnimationFrame
   (fn []
     (if-let [el (and (not= "" hash) (js/document.getElementById (.slice hash 1)))]
       (.scrollIntoView el)
       (js/window.scrollTo 0 0)))))

(defn Layout
  "The router's root: header and footer around the current route."
  [props]
  (let [loc (useLocation)]
    (createEffect (fn [] (.-pathname loc) (scroll-to-hash (.-hash loc))))
    #jsx [:<>
          [Header]
          [:main {:id "top"} (:children props)]
          [Footer]]))
