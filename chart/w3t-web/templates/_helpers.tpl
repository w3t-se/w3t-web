{{- define "w3t-web.labels" -}}
app.kubernetes.io/name: w3t-web
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Values.image.tag | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{- define "w3t-web.selector" -}}
app.kubernetes.io/name: w3t-web
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "w3t-web.env" -}}
- { name: SITE_URL, value: {{ .Values.app.siteUrl | quote }} }
- { name: NOTIFY_TO, value: {{ .Values.app.notifyTo | quote }} }
- { name: WEBINAR_JOIN_URL, value: {{ .Values.app.webinarJoinUrl | default "" | quote }} }
{{- range $lang, $url := .Values.app.webinarJoinUrls }}
- { name: WEBINAR_JOIN_URL_{{ $lang | upper }}, value: {{ $url | default "" | quote }} }
{{- end }}
- { name: MAILGUN_DOMAIN, value: {{ .Values.app.mailgun.domain | quote }} }
- { name: MAILGUN_URL, value: {{ .Values.app.mailgun.url | quote }} }
- { name: HUBSPOT_PORTAL_ID, value: {{ .Values.app.hubspot.portalId | quote }} }
- { name: HUBSPOT_FORM_GUID, value: {{ .Values.app.hubspot.formGuid | quote }} }
- { name: HUBSPOT_FORMS_URL, value: {{ .Values.app.hubspot.formsUrl | quote }} }
- name: MAILGUN_API_KEY
  valueFrom:
    secretKeyRef:
      name: {{ .Values.app.mailgun.apiKeySecret }}
      key: api-key
      optional: true
{{- end }}
