---
title: "KEP-4080: Kubernetes lässt Container endlich aus seinem Kern werfen. Warum das gut ist und was man damit anfangen kann"
seo_title: "KEP-4080: Kubernetes ohne Container im Kern"
description: "KEP-4080 trennt den Kubernetes API Server vom Container-Code. Wir gehen weiter: ein Kern ohne Pods, Maschinen auf zehn Betriebssystemen und Container als Modul."
slug: "kep-4080-kubernetes-ohne-container"
date: "2026-12-05"
cover_image: "/img/blog/covers/de/kep-4080-kubernetes-ohne-container.jpg"
author: "Timur Tukaev"
type: "article"
topics: ["Kubernetes", "Open Source", "CNCF", "Platform Engineering", "Distributed Systems"]
language: "de"
hreflang_en: "/blog/2026/12/kep-4080-kubernetes-without-containers/"
related_posts: ["/de/blog/2026/11/kubernetes-router-ohne-container/", "/de/blog/2026/11/infrastruktur-von-morgen-kubernetes-ohne-nodes/", "/de/blog/2026/10/kubernetes-als-linux-kernel-distributionen-paketmanager/"]
---

Schon lange wollte ich ein Manifest darüber schreiben, dass die Container-Schicht Kubernetes heute mehr bremst, als sie seiner Verbreitung hilft. Was einst sein wichtigstes Merkmal war, ist für mich heute Ballast. Kubernetes hat eine großartige API und einen großartigen Control Plane, und darin liegt seine eigentliche Stärke. Alles, was mit Containern zu tun hat und im Kern des Orchestrators steckt, schränkt ihn dagegen stark ein. Es bindet Kubernetes zu eng an Linux und dessen Ökosystem. Es steht im Weg, wenn man Kubernetes als universellen Orchestrator positionieren will, denn viele Ingenieure sehen darin nur einen Container-Orchestrator. Und es erschwert die interessanteren, ungewöhnlichen Einsatzfälle. Natürlich nutzen schon viele Projekte die Stärke der API und kommen ohne Container aus, aber das Container-Erbe lebt in ihnen meist trotzdem weiter, einfach weil sich diese Schicht nicht vom Kern trennen lässt.

Meine Sicht ist einfach: Damit Kubernetes den nächsten Sprung machen kann, muss es die gesamte Container-Schicht aus seinem Kern werfen. Vor ein paar Tagen habe ich mich an dieses Manifest gesetzt und gleich zu Beginn festgestellt, dass am 2. Dezember ein altes KEP aus dem Jahr 2023 wieder geöffnet wurde, genau das KEP, mit dem sich Kubernetes ohne die Container-Schicht bauen lässt. Es passt auch zu der Richtung, in die sich der Kern von Kubernetes seit Jahren bewegt. dockershim ist bereits verschwunden ([seit 1.24](https://kubernetes.io/blog/2022/02/17/dockershim-faq/)), ebenso der Code der Cloud-Provider für AWS, Azure, GCP, OpenStack und vSphere ([bis 1.31](https://kubernetes.io/blog/2024/05/20/completing-cloud-provider-migration/), in der laut den Maintainern größten Migration in der Geschichte von Kubernetes), und die Volume-Treiber wandern nach CSI aus. All das fügt sich in das [Komplexitätsbudget](https://thenewstack.io/tim-hockin-kubernetes-needs-a-complexity-budget/), das Tim Hockin auf der KubeCon NA 2023 vorgeschlagen hat: Komplexität ist eine begrenzte Ressource, also sollte alles, was der Kern nicht braucht, ihn verlassen.

In diesem Artikel sehen wir uns an, wie Kubernetes dank KEP-4080 alles Gute an sich behalten und die Container-Schicht ablegen kann. Mit dem Guten meine ich die deklarative API, die Reconciliation-Schleife, RBAC, Namespaces, CRDs und Controller, die virtuelle Maschinen, Cloud-Ressourcen, Netzwerkgeräte und sogar Systeme ohne einen einzigen Container gleichermaßen gut verwalten. Außerdem zeige ich an funktionierenden Beispielen, warum die Bindung an Container stört, wie die Kubernetes-Community zehn Jahre gebraucht hat, um sie in KEP-4080 aufzubrechen, und was man erhält, wenn man diesen Weg bis zum Ende geht.

Und natürlich gibt es eine Distribution, die auf diesem KEP aufbaut. Ich habe einen Cluster aus ganz unterschiedlichen Betriebssystemen zusammengestellt, bis hin zur BSD-Familie, dem Nachfahren von Solaris, Android und Plan 9, und geprüft, wie diese saubere Kubernetes-API sogar Alltagsanwendungen wie Google Chrome verwalten kann, bis hin zur Live-Migration eines Browsers mitsamt seinen offenen Tabs.

Hier ist all das in einer einzigen Aufnahme aus unserer Testumgebung: der Kern ohne Pods, die Installation der Container-Module, Maschinen auf zehn Systemen, ein Deployment über sieben davon, exec in ein FreeBSD-Jail und eine illumos-Zone, ein Container mit seinen Daten und Chrome mit seinen Tabs, die zwischen Maschinen umziehen, und das Entfernen des Moduls, während die Workloads weiterlaufen.

![Eine Aufnahme aus der Testumgebung: der Kern ohne Pods, die Container-Module, Maschinen auf zehn Systemen und umziehende Workloads](01-everything.gif)

## Container im Kern binden Kubernetes an Linux

Beginnen wir damit, wo die Container-Schicht heute in Kubernetes sitzt. Das Pod-Objekt, eine Gruppe von Containern mit gemeinsamem Netzwerk und gemeinsamen Volumes, liegt in der API-Gruppe `core/v1`, in derselben Gruppe, die auch Namespace, Secret und ConfigMap definiert. Das kubelet ist fast vollständig um Pods herum gebaut. Der Scheduler denkt in Nodes und Pods, und auch das Netzwerkmodell von Kubernetes, mit einer Adresse pro Pod und Services als virtuellen Adressen, hinter denen Regeln auf jedem Node stehen, ist aus Containern hervorgegangen. Innerhalb von kube-apiserver lässt sich die generische API-Mechanik nicht von den Container-Typen trennen: Ein Prozess und eine Gruppe bedienen beides.

In der Kubernetes-API bedeutet „Container“ einen ganz bestimmten Satz von Funktionen des Linux-Kernels: Namespaces, Control Groups (cgroups), seccomp-Filter für Systemaufrufe und die Sicherheitsmodule SELinux und AppArmor. Die Felder eines Pods beschreiben genau diese Funktionen, und Windows zeigt das am deutlichsten. Windows-Server-Nodes kamen 2019 mit Kubernetes 1.14 hinzu, und sie laufen nativ, ohne VMs und ohne WSL. Doch für ein weiteres Betriebssystem musste das Pod-Schema das Feld `spec.os` bekommen, einen eigenen Block `windowsOptions` und eine eigene Art privilegierter Container, HostProcess. Der Validierungscode für Pods erhielt zudem eine Funktion, die unter Windows zwölf Felder verbietet: die seccomp- und AppArmor-Profile, die SELinux-Optionen, fsGroup, runAsUser, runAsGroup, zusätzliche Gruppen, sysctls, hostPID, hostUsers und zwei weitere Felder rund um SELinux und Gruppen. Sie alle beschreiben Linux-Funktionen und haben auf einem anderen Betriebssystem schlicht keine Bedeutung. All das musste also in den Kern hineingezwängt werden.

Eine Zeile aus derselben Validierungsdatei, `pkg/apis/core/validation/validation.go`, sagt sogar noch mehr:

```go
var validOS = sets.New(core.Linux, core.Windows)
```

`spec.os.name` akzeptiert genau zwei Werte, und die Standard-API für Pods kennt keine anderen Betriebssysteme. Einen Pod für FreeBSD, illumos oder macOS kann man darin nicht beschreiben. Der Control Plane von Kubernetes läuft nach wie vor nur unter Linux, und ein gewöhnlicher Linux-Container, und das sind die meisten Container, läuft auf macOS, FreeBSD oder Windows nur in einer VM mit Linux-Kernel. So funktionieren Docker Desktop, Podman Machine und Apple container.

So antwortet ein unveränderter kube-apiserver, wenn man ihn um einen Pod für FreeBSD bittet und danach um einen Pod für Windows mit Feldern, die Linux-Funktionen beschreiben:

![kube-apiserver lehnt einen Pod für FreeBSD ab und verbietet Linux-Felder in einem Pod für Windows](02-pod-validation.gif)

Das ist das Hauptargument dieses Artikels. Indem Kubernetes Container in seinen Kern eingebaut hat, hat es sich an eine Art von Workload gebunden und über sie an ein Betriebssystem. Jedes neue Betriebssystem wird zu einer Ausnahme, die von Hand ins Pod-Schema eingenäht wird, und in sieben Jahren ist das nur einmal geschehen, für Windows. Nimmt man die Container aus dem Kern, verschwindet diese Bindung: Der Kern beschreibt, was laufen soll, und ein Workload-Modul auf jedem Betriebssystem entscheidet, wie es läuft und welche Arten von Workloads es überhaupt unterstützt.

## Wie die Idee hinter KEP-4080 entstand und sich entwickelte

Die Geschichte ist für sich genommen wichtig: In zehn Jahren hat sich die Begründung mehrmals geändert, und kein einziges Mal lautete sie „Holen wir diese verdammten Container einfach aus dem Kern“.

Alles begann mit der Erweiterbarkeit. 2016–2017 lösten die Maintainer die Mechanik von kube-apiserver in eine eigene Bibliothek heraus, [k8s.io/apiserver](https://github.com/kubernetes/apiserver), damit sich andere API Server genauso bauen lassen wie Kubernetes selbst. kube-aggregator und Service Catalog nutzten sie als Erste. Etwa zur selben Zeit bekam Kubernetes den [API Aggregation Layer](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/apiserver-aggregation/) und CRDs, mit denen man einem Cluster neue Ressourcentypen hinzufügen kann, ohne zu warten, bis sie in die Hauptcodebasis von Kubernetes aufgenommen werden. 2018 schrieb Brian Grant im Architekturdokument [„Kubernetes Resource Model“](https://github.com/kubernetes/design-proposals-archive/blob/main/architecture/resource-management.md), dass Kubernetes nicht nur über eine API gesteuert, sondern um eine API herum gebaut ist und dass sich dieser Ansatz für die Verwaltung von allem eignet, nicht nur von Containern. Pods zu entfernen schlug damals trotzdem niemand vor.

2019 begannen die Maintainer, hyperkube auslaufen zu lassen, ein einzelnes Binary, das alle Kubernetes-Komponenten bündelte, und lieferten es ab 1.19 nicht mehr aus ([kubernetes#88676](https://github.com/kubernetes/kubernetes/pull/88676)). Die meisten betrieben die Komponenten ohnehin als getrennte Programme, und hyperkube stand dem Auszug des Cloud-Provider-Codes aus dem Kern im Weg. Seitdem sind die Maintainer gegenüber allem misstrauisch, was alles in einem bündelt.

Öffentlich vorgeschlagen wurde Kubernetes ohne Container zum ersten Mal im Mai 2021. In einem kurzen Vortrag auf der KubeCon EU, „Kubernetes as the Control Plane for the Hybrid Cloud“, fragte Clayton Coleman von Red Hat, wie die Kubernetes-API ohne Pods, Container und Nodes aussähe, und zeigte [kcp](https://github.com/kcp-dev/kcp), einen Prototyp auf Basis eines Kubernetes-Forks. kcp verfolgte drei Ziele. Das erste war ein Control Plane ganz ohne Container-Typen. Das zweite waren Workspaces: Jeder wirkt für seinen Nutzer wie ein eigener Cluster mit eigener API und eigenen CRDs, kostet den Control Plane aber etwa so viel wie ein gewöhnlicher Namespace, sodass jedes Team oder jeder Kunde einer Plattform einen eigenen bekommen kann. Das dritte war, Workloads über viele echte Cluster zu verteilen, die über eine einzige API verwaltet werden.

Im Juni desselben Jahres wurde kcp in einem Meeting der SIG Architecture vorgestellt. Die Idee, dass die Kubernetes-API für sich genommen wertvoll ist, auch ohne Container, gefiel, doch man riet davon ab, alle drei Ziele auf einmal zu verfolgen. Vorgeschlagen wurde, mit einem API Server zu beginnen, der nur CRDs bedient. Ein solcher Server prüft die zentrale Wette von kcp, dass die API ohne die eingebauten Container-Typen nützlich ist, ohne Workspaces und Multi-Cluster mitzuschleppen, und lässt sich daher für sich allein diskutieren und annehmen. Im selben Meeting zeigte sich auch das wichtigste technische Hindernis: Namespaces sind in derselben Core-API-Gruppe definiert wie Pods, sodass man Pods nicht entfernen kann, ohne Namespaces anzufassen. Genau dieses Problem sollte KEP-4080 später lösen.

Die nächsten zwei Jahre lebte kcp auf seinem eigenen Fork, und mit jedem neuen Upstream-Release von Kubernetes mussten seine Entwickler ihre Änderungen erneut nachziehen. Auf die gemeinsamen Kubernetes-Typen konnte sich kcp ebenfalls nicht verlassen. 2022 wurde das Feld ClusterName aus den Objekt-Metadaten entfernt ([kubernetes#108717](https://github.com/kubernetes/kubernetes/pull/108717)): Kubernetes selbst nutzte es nie, aber kcp unterschied damit seine Workspaces. Es wurde klar, dass kcp keine für sich reservierten Felder in den eingebauten Typen brauchte, sondern einen Weg, seinen eigenen API Server ohne Fork aus Kubernetes-Code zu bauen. Im Sommer 2023 hielten Stefan Schimanski und Mike Spreitzer das als [KEP-4080, „Generic Control Plane“](https://github.com/kubernetes/enhancements/issues/4080) fest. Es wurde schnell und fast ohne Diskussion genehmigt. Nur David Eads warnte davor, alle Komponenten in ein einziges Binary zu packen, weil er sich an hyperkube erinnerte, und die Autoren bestätigten, dass sie es nicht zurückbringen wollten.

Für kcp bedeutete die Genehmigung, dass es seine eigenen Änderungen im Kubernetes-Fork verkleinern und vielleicht eines Tages ganz auf den Fork verzichten konnte. Im September 2023 wurde kcp in die [CNCF Sandbox](https://www.cncf.io/projects/kcp/) aufgenommen, und seine Bewerbung nannte das genehmigte KEP-4080 als bereits getanen Schritt zu seinem Hauptziel: die eigenen Änderungen am Kubernetes-Code so klein wie möglich zu halten und im Idealfall gar keinen Fork mehr zu brauchen.

2024 trennte Schimanski den Code des generischen Control Plane in zwölf aufeinanderfolgenden PRs vom Container-Code, und Kubernetes 1.31 lieferte einen [Beispiel-API-Server ohne die Container-APIs](https://pkg.go.dev/k8s.io/kubernetes@v1.31.0-rc.0/pkg/controlplane/apiserver/samples/generic) samt Integrationstest aus. Inzwischen wurde das KEP anders begründet als 2021. Damals ging es um die Hybrid Cloud, also darum, Ressourcen in mehreren Clouds und eigenen Rechenzentren von einer Stelle aus zu verwalten. Jetzt ging es um Platform Engineering: Ein internes Team baut eine Self-Service-Plattform für die Entwickler des Unternehmens, die Datenbanken, Umgebungen und Zugänge über die eigene API der Plattform anfordern, und für eine solche API passt ein Kubernetes-Kern ohne Container besser als der vollständige. So lautet auch der Titel des Vortrags von Schimanski und Kollegen auf der KubeCon EU 2024: [„Why Kubernetes Is Inappropriate for Platforms, and How to Make It Better“](https://www.kubermatic.com/resources/why-kubernetes-is-inappropriate-for-platforms-and-how-to-make-it-better/). Neben kcp bauen bereits andere Projekte ihre eigenen Control Planes auf diesem Beispiel auf, etwa [Milo](https://github.com/datum-cloud/milo) von Datum und [multicluster-controlplane](https://github.com/open-cluster-management-io/multicluster-controlplane) von Open Cluster Management.

Danach kam die Arbeit lange nicht voran. Der Code von 2024 funktionierte, aber niemand stellte das eigene Repository, die Dokumentation oder den formalen Abschluss des KEP fertig. Im November 2026 schloss ein Bot das Issue als veraltet, und elf Tage später wurde es wieder geöffnet, weil Schimanski und Sergiusz Urbaniak sich der Sache erneut angenommen hatten. Am 2. Dezember 2026 öffnete Urbaniak einen [PR](https://github.com/kubernetes/enhancements/pull/6540), der beschreibt, wie das KEP im fertigen Zustand aussehen soll: ein eigenes Repository k8s.io/generic-controlplane, etwa zehn PRs und der Abschluss bis Kubernetes 1.41.

In zehn Jahren ging die Idee von „Neue APIs sollen hinzukommen können, ohne auf den Hauptcode von Kubernetes zu warten“ über „Die Hybrid Cloud ohne Pods verwalten“ zu „Gemeinsamer Code für alle, die einen Control Plane auf der Kubernetes-API bauen“. In keiner Phase hatte die Community vor, Container aus Kubernetes selbst zu entfernen, deshalb lohnt es sich, klar zu sagen, was KEP-4080 tut und was nicht.

KEP-4080 teilt den Quellcode von kube-apiserver in zwei Teile. Der eine ist generisch: Objektspeicher, Namespaces, RBAC, CRDs, Audit, Watch. Der andere umfasst alles, was mit Containern zu tun hat: Pods, Nodes, Services, Volumes. Nach der Teilung kann jeder aus dem generischen Teil einen eigenen API Server ganz ohne Container-Typen bauen, und das funktioniert bereits. Das Kubernetes aber, das man in seinen Clustern installiert, ändert sich nicht: kube-apiserver wird weiterhin aus beiden Teilen gebaut, und Pods, Nodes und Services sind wie zuvor fest eingebaut. Einen gewöhnlichen Cluster kann man nicht in einen ohne Pods verwandeln, und einem containerfreien Server kann man Pods nicht als separates Modul hinzufügen, weil Kubernetes dafür keinen Mechanismus hat.

Mit anderen Worten: KEP-4080 teilt den Code, nicht die API. Deshalb heißt es im Titel „lässt werfen“: Der erste Schritt ist getan, aber aus dem gewöhnlichen Kubernetes lassen sich Container noch nicht entfernen.

## Was passiert, wenn man die Idee zu Ende denkt

Wir haben in einer Testumgebung geprüft, wie weit man kommt, wenn man diese Idee zu Ende denkt. Der Weg führt von dem, was Kubernetes heute schon hat, zu einem Kern, dessen Container in einem separaten, einsteckbaren API Server leben, und zu Paketen, die selbst angeben, ob sie Container brauchen. Zu jedem Abschnitt unten gibt es Code und eine Aufnahme aus der Testumgebung. Der gesamte Code ist Open Source unter Apache 2.0: Kern, Agent und Module liegen im Repository [tym83/uncontained](https://github.com/tym83/uncontained), Router, physis und Paketmanager in der Organisation [kuberoot-dev](https://github.com/kuberoot-dev).

### Generic Control Plane: ein Kubernetes API Server ohne Pods

Zusammen mit KEP-4080 hat das Kubernetes-Repository ein Beispiel für einen solchen Build bekommen, den Generic Control Plane. Das ist ein gewöhnlicher Kubernetes API Server, der nur aus dem generischen Teil des Quellcodes gebaut ist, ohne den Code, der Container bedient. Es gibt keine Pods, Nodes oder Services, alles andere ist vorhanden: Namespaces, Secrets, ConfigMaps, Service Accounts, RBAC, Events, Lease-Objekte, CRDs, der API Aggregation Layer, Audit und Watch. Ein gewöhnliches kubectl funktioniert damit, und Controller verbinden sich mit ihm genauso wie mit jedem anderen Cluster.

Auf diesem Beispiel haben wir unseren eigenen Server gebaut, uncontained, mit eingebettetem etcd und drei eigenen Ressourcentypen: Machine, Program und Run (mehr dazu unten). Am einfachsten sieht man den Unterschied an `kubectl api-resources`, das alle Ressourcentypen auflistet, die der API Server kennt. Auf einem gewöhnlichen Cluster umfasst diese Liste Dutzende Typen, darunter Pods, Nodes und Services. Auf unserem Server gibt der Befehl Folgendes aus:

![kubectl api-resources auf dem uncontained-Kern: Machine, Program und Run sind vorhanden, Pods, Nodes und Services nicht](03-api-resources.gif)

In der Core-Gruppe `v1` bleiben sechs Typen übrig: configmaps, events, namespaces, resourcequotas, secrets und serviceaccounts. Pods, Nodes und Services stehen nicht in der Liste und lassen sich auf diesem Server auch nicht anlegen. Die Basis stammt zudem nicht von uns, sondern ist das Beispiel aus dem Kubernetes-Repository, dem wir nur unsere eigenen Typen hinzugefügt haben, sodass jeder denselben Server bauen kann.

### kube-apiserver durch den Generic Control Plane ersetzen

Dieser Server taugt schon jetzt für mehr als Demos. [kuberoot](https://github.com/kuberoot-dev/kuberoot) ist unsere Linux-Distribution, in der sogar die Nodes über die Kubernetes-API verwaltet werden. Sie hat zwei Builds, die überhaupt keine Container brauchen: einen Router, bei dem die Kubernetes-API das Bedienfeld für Netzwerkschnittstellen und Routen ist, und das industrielle Edge-Gateway, das Geräte verwaltet. Beide liefen bisher mit einem vollständigen kube-apiserver samt allen Container-APIs, die niemand nutzte. Wir haben beide Distributionen auf einen Server umgestellt, der aus dem Beispiel von KEP-4080 gebaut ist, und dabei kubelet, containerd, runc und die CNI-Plugins aus dem System-Image entfernt. Mit anderen Worten: Wir haben beide vereinfacht und endlich herausgeschnitten, was sie nie gebraucht haben.

| kuberoot router | Vollständiger kube-apiserver | KEP-4080-Kern |
|---|---:|---:|
| Ressourcentypen in der API | 80 | 39 |
| Zeit bis zur Bereitschaft | 2,28 s | 1,93 s |
| Speicher im Leerlauf | 285 MB | 203 MB |
| Goroutinen | 2586 | 1361 |
| Komprimiertes System-Image | 316 MB | 233 MB |

Auf einer VM mit zwei Kernen und 2 GB RAM belegt der Router jetzt 265 MB statt 381 MB und das Gateway 215 MB statt 291 MB. Auf einem Gerät mit wenig Speicher ist das ein spürbarer Unterschied: Das freigewordene Drittel des Speichers geht ans Routing statt an eine API, die niemand aufruft.

![Der kuberoot-Router mit dem vollständigen kube-apiserver](04-router-before.gif)

![Derselbe Router mit dem KEP-4080-Kern](05-router-after.gif)

Das zweite Beispiel ist [physis](https://github.com/kuberoot-dev/physis), ein Kubernetes ohne Nodes, dessen Scheduler Workloads nach Energieverbrauch, Latenz und CO₂ platziert. Auch sein Control Plane ist auf den KEP-4080-Kern umgezogen, und physis besteht darauf seine eigene Conformance-Suite genauso wie auf dem vollständigen Server. In der Testumgebung belegt der API Server von physis im Leerlauf jetzt 210 MB statt 293 MB; die physis-Distribution bootete auf einer VM, alle zwanzig Agenten, die ihre Rechenressourcen verwalten, verbanden sich, und sie bestand alle 17 Prüfungen.

### Maschinen auf Linux, BSD, illumos, Plan 9, macOS, Windows und Android

Dieser und die folgenden Abschnitte laufen auf unserem uncontained-Server: dem Generic Control Plane aus dem Beispiel von KEP-4080 plus drei eigenen Ressourcentypen und einem eigenen Controller. Den Code des KEP selbst haben wir nicht verändert, alles Folgende sind CRDs, ein Controller und ein Agent darüber. Die Testumgebung besteht aus VMs in einem Cozystack-Cluster bei Hetzner, meinem Laptop und Runnern von GitHub Actions.

Ohne Container braucht es auch kein kubelet. Stattdessen läuft auf jeder Maschine ein kleiner uncontained-Agent. Der Agent registriert den Rechner in der API als Machine-Objekt, meldet sich alle paar Sekunden (und misst dabei die Latenz) und führt Workloads mit den Bordmitteln des Betriebssystems aus. Eine Machine ist nicht der vertraute Node: Ein Kubernetes-Node ist eine Maschine, auf der das kubelet Pods ausführt, eine Machine dagegen ist jeder Rechner mit dem Agenten, der etwas Eigenes ausführen kann, einen einfachen Prozess, ein WebAssembly-Modul oder eine installierte Anwendung. Was eine Maschine kann, führt der Agent in ihren Fähigkeiten auf, etwa `exec`, `wasm` oder `app:google-chrome@<version>`.

Der Agent ist ohne client-go geschrieben, die offizielle Client-Bibliothek von Kubernetes, und das hat einen Grund: client-go lässt sich nicht für Plan 9 bauen, weil eine seiner Abhängigkeiten einen System-Fehlertyp verwendet, den Plan 9 nicht hat. Die Kubernetes-API ist schlichtes HTTP und JSON, deshalb genügt dem Agenten die Standardbibliothek von Go. Dadurch lässt er sich für vierzehn Plattformen bauen, von Linux und Windows bis zu Plan 9 und WebAssembly im Browser.

In unserem Cluster liefen gleichzeitig neun Maschinen mit acht Betriebssystemen. Neben den vertrauten Linux, macOS und Windows waren das die BSDs und zwei weniger bekannte Systeme: illumos, der quelloffene Nachfahre von Suns Solaris (wir haben die Distribution OmniOS verwendet), und Plan 9, das Forschungsbetriebssystem der Bell Labs von den Schöpfern von Unix (die Distribution 9front).

| Maschine | Betriebssystem | Latenz |
|---|---|---:|
| VM bei Hetzner | Debian 13 | 3 ms |
| VM bei Hetzner | FreeBSD 15.0 | 6 ms |
| VM bei Hetzner | OpenBSD 8.0 | 4 ms |
| VM bei Hetzner | NetBSD 10.1 | 3 ms |
| VM bei Hetzner | OmniOS (illumos) | 3 ms |
| VM bei Hetzner | 9front (Plan 9) | 6 ms |
| Laptop hinter einem Heimrouter | macOS 26.4 | 215 ms |
| Runner von GitHub Actions | macOS 26.7 | 173 ms |
| Runner von GitHub Actions | Windows Server 2025 | 163 ms |

![kubectl get machines: neun Maschinen mit acht Betriebssystemen](06-machines.gif)

Die langsamen Verbindungen zum Laptop und zu den Runnern spielen keine Rolle: Der Control Plane läuft auf VMs bei Hetzner, und der Agent braucht nur eine ausgehende HTTPS-Verbindung, sodass Maschinen hinter NAT beitreten, ohne Ports zu öffnen. Die Runner mit Windows und macOS treten ohne gespeicherte Secrets bei: Der Agent legt das OIDC-Token vor, das GitHub für den CI-Job ausstellt, und der API Server prüft es mit der Standardauthentifizierung von Kubernetes.

Android ist ein Sonderfall. Auf Telefonen wird der Agent als gewöhnliche App (APK) ausgeliefert. Er läuft dauerhaft mit einer Benachrichtigung, damit Android ihn nicht beendet, arbeitet weiter, wenn das Telefon in den Doze-Modus wechselt, und tritt dem Cluster per QR-Code bei. Wir testen ihn in der CI auf einem Emulator mit Android 14.

Auch der API Server ist portabel: Er lässt sich unverändert für Linux, Windows, macOS und Android bauen. Für die BSDs waren 22 geänderte Zeilen in zwei Bibliotheken nötig, von denen der Server abhängt: Dem Kubernetes-Code (`pkg/securitycontext`) fehlte für sie eine Funktion zum Zählen der CPUs, und der Bibliothek go-systemd fehlte eine Konstante für NetBSD. illumos brauchte weitere 60 Zeilen, hauptsächlich, weil es die Socket-Option `SO_REUSEPORT` nicht kennt. Am meisten brauchte Plan 9, 712 Zeilen in zwölf Modulen. Der Großteil davon entfiel auf bbolt, die Storage-Engine unter etcd. bbolt liest seine Datenbank nicht mit gewöhnlichen Lesezugriffen, sondern bildet die Datei mit dem Systemaufruf mmap in den Speicher ab, sodass ihr Inhalt wie ein gewöhnlicher Speicherbereich aussieht. Plan 9 hat kein mmap. Deshalb hält bbolt unter Plan 9 eine vollständige Kopie der Datenbankdatei im Speicher und aktualisiert sie bei jedem Schreibvorgang auf die Platte. Und statt Dateisperren, die Plan 9 ebenfalls fehlen, wird die Datenbank als Datei für exklusive Nutzung geöffnet (das Flag DMEXCL), die immer nur ein Prozess gleichzeitig öffnen kann.

Das hat seinen Preis. Die gesamte Datenbank muss in den RAM passen, daher schlagen die Tests von bbolt mit Datenbanken ab einem Gigabyte unter Plan 9 fehl. Beschädigt ein anderer Prozess die Datenbankdatei hinter dem Rücken von bbolt, bemerkt die Kopie im Speicher das nicht. Und nicht jedes Dateisystem von 9front hält sich an die exklusive Nutzung: cwfs und gefs tun es, hjfs nicht, und dort können zwei Prozesse dieselbe Datenbank öffnen. Damit startete auf 9front ein Kubernetes Control Plane mit eingebettetem etcd, und kubectl unter Linux legte darin Objekte an, las und löschte sie und beobachtete Änderungen.

![Ein API Server mit eingebettetem etcd startet auf FreeBSD, OpenBSD, NetBSD und OmniOS](07-apiserver-everywhere.gif)

![kubectl unter Linux verwaltet einen Kubernetes API Server, der auf 9front läuft](08-plan9-control-plane.gif)

Jede Änderung ist ein eigener Patch, einer pro Modul und System. Die Patches für die BSDs und illumos sind so klein, dass wir sie sogar upstream an Kubernetes, etcd und bbolt schicken können.

### Workloads zwischen Maschinen verschieben

Sobald Maschinen eine gemeinsame API teilen, können Workloads zwischen ihnen umziehen, so wie Pods zwischen Nodes, nur über Betriebssystemgrenzen hinweg. uncontained hat dafür zwei Ressourcentypen. Ein Program beschreibt eine Workload: was ausgeführt wird (ein Executable, ein WebAssembly-Modul, ein Image oder eine installierte Anwendung), wie viele Instanzen und auf welchen Systemen sie laufen darf. Ein Run ist eine Instanz dieser Workload auf einer bestimmten Maschine, ähnlich wie ein Pod zu einem Deployment. Unser Controller beobachtet die Maschinen, und wenn sich eine nicht mehr meldet, startet er eine Instanz der Workload auf einer anderen passenden Maschine.

Damit eine Workload nach einem Umzug nicht von vorn beginnt, kann sie ihren Zustand von Zeit zu Zeit sichern, etwa die Nummer des zuletzt abgeschlossenen Schritts. Der Agent speichert diesen Schnappschuss, einen Checkpoint von bis zu 64 KB, im Status des Run in der API, und der Agent auf der neuen Maschine stellt ihn vor dem Start wieder her. Der Zustand reist mit dem Objekt durch die API, daher brauchen die Maschinen keine gemeinsame Platte.

Am spannendsten ist hier WebAssembly, und zwar ganz ohne Browser. WebAssembly ist portabler Bytecode: Man kompiliert ein Programm einmal dafür, und es ist weder an eine CPU noch an ein Betriebssystem gebunden. Der Agent bettet wazero ein, eine in reinem Go geschriebene WebAssembly-Laufzeit, die überall läuft, wo sich der Agent selbst bauen lässt, Plan 9 eingeschlossen. Dieselbe `.wasm`-Datei läuft also unverändert auf allen neun Maschinen, und ihr Umzug besteht nur darin, sie auf einer Maschine anzuhalten und auf einer anderen aus ihrem Checkpoint zu starten.

In unserer Testumgebung zählt eine solche Workload Primzahlen und reist Plan 9 → Windows → macOS → illumos. Auf jeder Maschine zählt sie ab der Zahl weiter, bei der sie auf der vorherigen aufgehört hat. Vier Betriebssysteme, vier Kernel und ein Programm, das nie neu kompiliert wurde.

![Eine WebAssembly-Workload zieht Plan 9 → Windows → macOS → illumos um und zählt weiter](09-wasm-move.gif)

Das zweite Beispiel prüft den Ausfall einer Maschine. Wir haben den Agenten auf dem Laptop angehalten; etwa eine Minute später markierte der Controller den Laptop als nicht verfügbar und startete eine Instanz der Workload auf FreeBSD, die ab dem letzten Checkpoint weiterzählte.

![Der Laptop ist weg, die Workload ist auf FreeBSD umgezogen und hat ab ihrem Checkpoint weitergemacht](10-reschedule.gif)

### Google Chrome als Workload im Cluster

Wenn jeder Rechner eine Maschine sein kann, muss auch eine Workload weder ein Container noch für einen Cluster geschriebener Code sein. Es kann eine bereits installierte Anwendung sein, zum Beispiel Google Chrome. Ist Chrome installiert, fügt der Agent der Maschine die Fähigkeit `app:google-chrome@<version>` hinzu. Der Zustand der Workload ist die Liste der offenen Tabs: Der Agent liest sie über das Chrome DevTools Protocol aus und speichert sie als Checkpoint. Zieht die Workload auf eine andere Maschine um, öffnet der Agent dort dieselben Tabs.

Chrome zog von einem MacBook auf eine Windows-Maschine um und öffnete dort dieselben drei Tabs.

![Chrome zieht samt offenen Tabs von macOS auf Windows um](11-chrome-macos-windows.gif)

Android war kniffliger, denn auf einem Telefon ist das Chrome DevTools Protocol nur für den Benutzer `shell` zugänglich, unter dem adb läuft, und für gewöhnliche Apps gesperrt. Seit Android 11 kann sich ein Telefon per WLAN mit seinem eigenen Debugging-Dienst verbinden, deshalb koppelt sich unsere App einmalig mit diesem Dienst. Unser erster Versuch, darüber einen Helfer mit `shell`-Rechten zu starten, scheiterte: Die SELinux-Richtlinie von Android erlaubt nur dem Debugging-Daemon adbd, sich mit dem Socket von Chrome zu verbinden. Also bittet der Agent adbd, die Verbindung zu Chrome in seinem Namen zu öffnen, so wie es `adb forward` von einem Rechner aus tut. Damit wandern Tabs auf das Telefon und zurück, und wir umgehen die Sandbox von Android allein mit den Bordmitteln von Android.

![Die Tabs kommen in Chrome auf Android an](12-android-chrome-tabs.gif)

![Tabs ziehen von Linux in Chrome auf Android um und wieder zurück](13-chrome-android-roundtrip.gif)

So sieht es auf dem Bildschirm des macOS-Runners aus: die Tabs, bevor sie auf das Telefon gewandert sind, und dieselben Tabs nach ihrer Rückkehr.

![Chrome auf macOS vor dem Umzug](14-macos-chrome-before.png)

![Chrome auf macOS, nachdem die Tabs zurückgekehrt sind](15-macos-chrome-after.png)

### Container-Images für verschiedene Betriebssysteme

Bisher hatte der Cluster überhaupt keine Container. Holen wir sie jetzt zurück, aber nicht in den Kern, sondern auf die Maschinen. Container ausführen zu können wird zu einer Fähigkeit der Maschine, genauso wie ein installiertes Chrome.

Beginnen wir mit dem Image. Das OCI-Format erlaubt schon lange, dass ein Image Builds für mehrere Plattformen enthält: Die Registry speichert einen Index, in dem jedes Paar aus Betriebssystem und Architektur auf seine eigene Variante verweist. Docker nutzt das für linux/amd64 und linux/arm64, aber nichts im Format beschränkt es auf Linux. Wir haben Images gebaut, die neben dem Linux-Build native Builds für FreeBSD, OpenBSD, NetBSD, illumos, macOS, Windows und Plan 9 enthalten. Beim Start wählt der Agent aus dem Index die Variante für sein Betriebssystem und führt den Container mit den Bordmitteln des Systems aus, ohne VM. Eine Workload kann die Betriebssysteme auflisten, auf denen sie laufen darf, und unser Controller wählt dann eine Maschine in dieser Reihenfolge: zuerst eine, für deren Betriebssystem das Image einen nativen Build enthält, und falls es keine gibt, eine Maschine, die die WebAssembly-Variante des Images ausführen kann.

![Ein OCI-Image-Index: Jede Maschine nimmt ihren eigenen nativen Build](16-oci-image-index.gif)

Auf der Konsole von 9front sieht man einen Container aus demselben Image, der auf Plan 9 läuft und eine Anfrage beantwortet:

![Ein Container aus einem OCI-Image läuft auf 9front](17-9front-console.png)

Bleiben die Millionen vorhandener Images, die nur für Linux gebaut sind. Für sie haben wir einen Konverter geschrieben, `unc convert`: Er nimmt ein gewöhnliches Linux-Image und fügt ihm Varianten für andere Betriebssysteme hinzu. Eine solche Variante lässt sich auf drei Wegen erzeugen, und sie unterscheiden sich darin, wie viel langsamer der Container im Vergleich zu einem nativen Build läuft. Der Konverter probiert sie der Reihe nach durch, vom schnellsten zum langsamsten.

1. Enthält das Image ein Go-Programm, liest der Konverter die Build-Informationen (Modul, Version, Flags) aus dem Binary und baut es aus dem Quellcode für das Zielbetriebssystem neu. Das Ergebnis ist derselbe native Build, ohne Geschwindigkeitseinbuße.
2. Enthält das Image Python oder Node.js, legt der Konverter den Interpreter des Zielbetriebssystems in die Variante und übernimmt die Skripte aus dem Image. Auch hier bleibt die Geschwindigkeit nahe am nativen Build.
3. Enthält das Image ein kompiliertes C-Programm, bleibt nur die Emulation. Dafür nutzt der Konverter blink, einen Emulator, der Linux-Programme in einem gewöhnlichen Prozess ohne VM ausführt. Das ist der langsamste Weg; die Zahlen folgen unten.

Der Konverter ist Teil des uncontained-Repositorys, und die [Dokumentation](https://github.com/tym83/uncontained/blob/main/docs/convert-coverage.md) erklärt, wie man ihn verwendet und welche Images er verarbeiten kann. Zum Beispiel fügt `unc convert redis:7 --to freebsd/amd64,illumos/amd64 --push ghcr.io/<your-account>/redis` dem redis-Image Varianten für FreeBSD und illumos hinzu und schiebt das Ergebnis in Ihre Registry.

Wir haben geprüft, was tatsächlich funktioniert. Ein Lauf zählte nur, wenn der Container echte Arbeit leistete: redis beantwortete Befehle und behielt einen Schlüssel, der Webserver lieferte eine Seite aus, das Skript gab seine Ausgabe aus. In der Tabelle bedeutet „nativ“ einen Build für dieses Betriebssystem, „blink“ ein Linux-Programm unter dem Emulator, „Interpreter“ den eingesetzten Interpreter dieses Betriebssystems, „chroot“ die Ausführung unter Linux in einem isolierten Root-Dateisystem, „nein“, dass es nicht funktioniert hat, und ein Strich, dass es überhaupt keinen Weg dafür gibt.

| Image | Linux | FreeBSD | OpenBSD | NetBSD | illumos | Plan 9 | macOS | Windows | Android |
|---|---|---|---|---|---|---|---|---|---|
| hello (unseres) | chroot | nativ | nativ | nativ | nativ | nativ | nativ | nativ | nativ |
| Caddy (unseres) | chroot | nativ | nativ | nativ | nativ | — | nativ | nativ | nativ |
| Python-Beispiel (unseres) | chroot | nativ | nativ | nativ | nativ | — | nativ | nativ | nein |
| redis | chroot | blink | blink | nein | blink | — | nein | nein | — |
| nginx | chroot | blink | blink | nein | blink | — | nein | nein | — |
| python | chroot | blink | blink | blink | blink | — | Interpreter | Interpreter | nein |
| busybox | chroot | blink | blink | blink | blink | — | blink | nein | nein |

Unveränderte Images von Docker Hub liefen auf FreeBSD, OpenBSD und illumos ohne Neubau und ohne VM. Auf Android führt die Agenten-App native Builds aus Images selbst aus, kann aber keine Container starten, deren Programme gegen glibc gebaut sind. Android legt jeder App einen seccomp-Filter für Systemaufrufe auf, und auf x86_64 blockiert dieser Filter `access`, `set_robust_list`, `rseq` und `clone3`, die der Loader von glibc beim Start aufruft. Unter `adb shell` gibt es diesen Filter nicht, und dieselben Images laufen dort über den Loader, der im Image mitkommt. Überall sonst hat jedes Scheitern eine konkrete Ursache. Auf macOS mit Apple Silicon sind Speicherseiten 16 KB groß, und unter dem Emulator blink stürzt redis ab, während nginx beendet wird, bevor es Anfragen beantwortet. Unter Windows stürzt blink ab, wenn es versucht, die Programmdatei in den Speicher abzubilden. NetBSD fehlt die Bibliothek, die epoll von Linux emuliert, und ohne sie starten redis und nginx unter dem Emulator nicht. Plan 9 kann Linux-Programme überhaupt nicht ausführen, daher funktionieren dort nur native Builds und WebAssembly.

Ein Container kann auch samt seinen Daten zwischen Betriebssystemen umziehen. Wir haben einen Container, der einen Zähler in einem Volume führt, Linux → FreeBSD → Windows → illumos umziehen lassen. Kein einziger Wert ging verloren: Auf jeder neuen Maschine setzte der Zähler bei dem Wert fort, der im letzten Checkpoint gespeichert war.

![Ein Container mit einem Zähler in einem Volume zieht Linux → FreeBSD → Windows → illumos um, ohne Daten zu verlieren](18-container-move.gif)

Nun zum Overhead. Wir haben dieselbe Workload, die Suche nach den Primzahlen unter drei Millionen, auf drei Arten ausgeführt: als nativen Build, unter dem Emulator blink und in WebAssembly.

| Methode | Start | Berechnung | Speicher |
|---|---:|---:|---:|
| Nativer Build | 1–7 ms | 0,2–0,9 s | 4–10 MB |
| Emulator blink | ~55 ms | 17–21 s | 12–17 MB |
| WebAssembly | ~3 s | ~1,1 s | ~160 MB |

Ein nativer Build läuft so schnell wie jedes Programm auf diesem Betriebssystem, weil er genau das ist. Seine Kosten liegen woanders: Jede Variante muss gebaut, in der Registry gespeichert und auf ihrem Betriebssystem getestet werden. Unter blink brauchte dieselbe Workload 17–21 Sekunden statt der 0,2–0,9 Sekunden des nativen Builds, war also 20- bis 80-mal langsamer. WebAssembly rechnet fast so schnell wie nativ, braucht zum Start aber etwa drei Sekunden statt weniger Millisekunden und belegt etwa 160 MB Speicher statt 4–10 MB, weil der Agent das Modul bei jedem Start kompiliert.

### Pods und Nodes in einem separaten API Server, der sich in den Kern einstecken lässt

Jetzt zum Haupttest. Wir wollten gewöhnliche Pods, das kubelet und Deployments in den Cluster zurückholen, sie aber nicht im Kern leben lassen, sondern in einem separaten API Server, der sich mit einem Befehl in den Kern einstecken und ebenso leicht wieder entfernen lässt. Im Folgenden nennen wir diesen separaten Server zusammen mit dem kubelet und den übrigen Container-Komponenten das Container-Modul. Es gab eine Bedingung: kubectl, das kubelet, Controller und die übrigen Kubernetes-Werkzeuge mussten mit einem solchen Cluster ohne jede Änderung an ihrem Code funktionieren.

Das erste Hindernis war der API Aggregation Layer. Mit einem APIService-Objekt kann Kubernetes eine ganze API-Gruppe an einen externen Server übergeben: Der Client spricht mit dem Haupt-API-Server, und dieser leitet die Anfrage weiter. Für die Core-Gruppe `v1` funktioniert das aber nicht, denn ein APIService mit dem Namen `v1.` übernimmt den gesamten Pfad `/api`. Es gibt keinen Standardweg, Pods und Nodes an einen externen Server zu übergeben und Namespaces und Secrets im Kern zu behalten. Deshalb haben wir dem Kern ein eigenes Objekt ResourceDelegation hinzugefügt, das eine Ressource einem Server zuordnet. Der Kern leitet Anfragen für `/api/v1/namespaces/*/pods`, `/api/v1/nodes` und die übrigen Container-Ressourcen an das Modul weiter, führt die API-Beschreibungen zusammen und verfolgt, ob das Modul verfügbar ist. Für Clients ändern sich die Pfade nicht, sodass kubelet, kubectl und Controller nichts davon merken.

Das Modul selbst ist ein unveränderter kube-apiserver, der neben dem unveränderten kube-scheduler, kube-controller-manager, kubelet, kube-proxy und CoreDNS läuft. Eingesteckt wird es mit einem einzigen `kubectl apply`: Innerhalb von Sekunden beginnt der Kern, Pods, Nodes und Services zu bedienen, und die Zahl der Ressourcentypen wächst von 34 auf 75. Entfernt man das Modul, antwortet der Kern auf `kubectl get pods` wieder, dass er diesen Ressourcentyp nicht kennt, während uncontained-Workloads, die ohne Container laufen, weiterarbeiten.

![Der Kern ohne Modul: keine Pods](19-core-alone.gif)

![Das Modul wird mit einem Befehl installiert, und der Kern beginnt, Pods, Nodes und Services zu bedienen](20-install-module.gif)

![Deployments, Services, exec, logs und port-forward über den Kern](21-workloads.gif)

![Das Modul ist entfernt: Die Pods sind weg, Workloads ohne Container laufen weiter](22-remove-module.gif)

Der beste Beweis, dass das immer noch Kubernetes ist, ist die offizielle Conformance-Suite. Der Cluster aus Kern und Modul bestand 461 von 462 Conformance-Tests von Kubernetes v1.37. Einzig der Test für DRA-Objekte schlug fehl: etcd antwortete nicht rechtzeitig, weil die Testumgebung eine langsame Platte hatte. Für sich allein ausgeführt, bestand dieser Test. Unterwegs mussten wir mehrere Stellen reparieren, an denen sich ein Kern ohne Pods falsch verhielt. Das kubelet stürzte bei einem Service-Account-Token ab, das an keinen Pod gebunden war, deshalb signiert der Kern gebundene Tokens jetzt selbst. Der Kern lehnte seine eigenen Tokens ab, weil er den Pod in seinem eigenen Speicher suchte, während der Pod im Modul lebt; jetzt schlägt er Pods und Nodes im Modul nach. Und Admission-Regeln, Quotas und die admission webhooks des Kerns müssen ins Modul kopiert werden, weil das Modul Anfragen für seine eigenen Ressourcen selbst bearbeitet.

Die zweite Hälfte des Tests ist noch wichtiger. Wenn das Container-Modul separat eingesteckt wird, kann es mehr als eines geben, und sie können dieselbe Pod-API auf unterschiedliche Weise umsetzen. Neben dem Standardmodul haben wir ein zweites installiert: Es registriert einen Node für jede uncontained-Maschine, die nicht unter Linux läuft, und verwandelt die dort eingeplanten Pods in Workloads des Agenten. Jedes Betriebssystem bringt seine eigene Isolation mit: Auf FreeBSD läuft ein Pod in einem Jail (der in FreeBSD eingebauten Prozessisolation, die es lange vor Docker gab), auf illumos in einer Non-Global Zone (derselben Art eingebauter Isolation, geerbt von Solaris) mit eigener virtueller Netzwerkschnittstelle und Obergrenzen für CPU und Speicher, und auf OpenBSD, NetBSD, macOS und Windows als gewöhnlicher Prozess. Scheduler, Controller und kube-proxy bleiben unverändert.

Im Ergebnis verteilt ein einziges Deployment Pods über sieben Betriebssysteme, und `kubectl get pods -o wide` zeigt sie in einer gemeinsamen Liste. Wir haben einen Service vor Pods auf Linux, FreeBSD, illumos, OpenBSD und NetBSD gestellt, und Anfragen an ihn wurden von Pods auf allen fünf Systemen beantwortet. Logs, `kubectl exec` mit Terminal, attach und port-forward funktionieren in Pods auf jedem dieser Systeme, auch im Pod in einer illumos-Zone. Prüfungen nach dem Vorbild der Conformance-Tests (Start, Fehlschlag, Logs, Variablen aus ConfigMaps und Secrets, die Downward API, drei Arten von Volumes, Löschen) bestanden auf allen sieben Systemen.

![Zwei Module bedienen eine Pod-API](23-two-modules.gif)

![Ein Deployment verteilt Pods über sieben Betriebssysteme](24-pods-on-every-os.gif)

![Ein Pod in einer illumos-Non-Global-Zone mit eigener Adresse](25-illumos-zones.gif)

Von innen sieht das so aus: Auf der FreeBSD-Konsole zeigen `jls` und `ps -J` das Jail des Pods, und auf der OmniOS-Konsole zeigt `zoneadm` die Zone des Pods mit ihrer eigenen Adresse.

![Das Jail des Pods auf der FreeBSD-Konsole](26-freebsd-jail-console.png)

![Die Zone des Pods auf der OmniOS-Konsole](27-omnios-zone-console.gif)

Hier zeigt sich auch die Einschränkung vom Anfang wieder. `spec.os.name` akzeptiert weder freebsd noch illumos, deshalb muss das Betriebssystem eines Pods über das Node-Label `kubernetes.io/os` gewählt werden. Ein Modul kann einen Pod auf jedem Betriebssystem umsetzen, aber das Standardschema kann einen solchen Pod nicht beschreiben.

### Pakete, die Container brauchen

Bleibt das Ökosystem, denn fast alles, was man in einen Cluster installiert, setzt auf Pods: Helm-Charts bestehen aus Deployments und Services, Operatoren laufen selbst in Pods, und Richtlinien von Kyverno und Gatekeeper prüfen Felder von Pods. Wenn Container zu einem Modul werden, darf das Ökosystem nicht zerbrechen.

Helm selbst übersteht die Teilung unverändert: Es erzeugt beliebige Objekte aus Vorlagen und speichert den Zustand eines Release in einem Secret, und Secrets bleiben im Kern. Was das Ökosystem an Container bindet, ist nicht das Werkzeug, sondern zwei andere Dinge. Das eine ist der Inhalt der Charts: Fast jedes Chart beschreibt nicht, was eine Komponente tut, sondern wie man sie in einem Container ausführt. Das andere ist die ungeschriebene Regel, dass der Controller eines Operators in einem Pod im selben Cluster läuft, den er verwaltet.

Helm erledigt drei verschiedene Aufgaben auf einmal: Es erzeugt Konfiguration aus Vorlagen, beschreibt ein Paket (was eine Komponente bereitstellt und was sie braucht) und entscheidet, wo der Code des Controllers läuft. Trennt man diese Aufgaben, ist der Ersatz von Helm keine Revolution mehr. In diesem Modell beschreibt ein Paket einen Vertrag: welche APIs eine Komponente bereitstellt, welche sie benötigt und in welchem Artefakt ihr Controller steckt. Wo dieser Controller läuft, entscheidet der Cluster. Der Paketmanager [kubepkg](https://github.com/kuberoot-dev/kubepkg) hatte dafür schon Ansätze: Eine Abhängigkeit kann statt auf ein Paket auf eine Fähigkeit wie `api:monitoring.coreos.com/v1` verweisen, die entweder ein Paket oder der Cluster selbst bereitstellt. Wir haben ihn um Workload-Fähigkeiten erweitert: `workload:container`, `workload:process`, `workload:wasm` und `app:<name>`. Ein Cluster hat `workload:container`, wenn seine API Pods und Nodes bedient, die übrigen liest kubepkg aus den Fähigkeiten der uncontained-Maschinen. Enthalten die Charts eines Pakets Deployments, StatefulSets, Jobs oder andere Objekte, die Pods starten, fügt kubepkg die Anforderung `workload:container` selbst hinzu.

Container selbst werden dann einfach zu einem weiteren Paket, das Pods, Nodes und Services bereitstellt. Fehlt es in einem Cluster, hält kubepkg an, bevor die Installation überhaupt beginnt, ändert nichts im Cluster und erklärt, was fehlt. So lautet seine Meldung auf dem kuberoot-Router und auf dem uncontained-Kern ohne Container-Modul:

```
error: podinfo needs workload:container, which this cluster does not provide: it serves no pods and nodes.
These objects run pods:
  Deployment podinfo/podinfo
To provide it: install the container module (kubectl apply its ResourceDelegation and APIServices), or use a cluster that runs pods.
```

Auf demselben Kern installiert sich ein Paket, das nur WebAssembly braucht, und läuft auf einer Maschine. Und nach einem `kubectl apply` des Container-Moduls installiert derselbe Befehl podinfo, und sein Pod startet.

![kubepkg verweigert die Installation eines Charts auf einem Cluster ohne Pods und installiert es, sobald das Container-Modul eingesteckt ist](28-kubepkg-capabilities.gif)

Neue Paketformate für Kubernetes gab es schon früher: KPM, CNAB, KUDO, Glasskube. Keines davon hat sich durchgesetzt, weil niemand seine Software in ein neues Format umpacken wollte. Deshalb bleibt ein Chart hier ein Chart, und daneben steht eine Beschreibung dessen, was es benötigt und was es bereitstellt. Das Ökosystem kann schrittweise auf dieses Modell umsteigen, und jeder Autor entscheidet selbst, wann er sagt, dass seine Komponente auch woanders als in einem Container läuft.

## Den Code zu teilen reicht nicht

All das führt zur wichtigsten Schlussfolgerung über KEP-4080. Die Teilung des Codes, die es gerade abschließt, ist notwendig und nützlich: kcp, Milo, der kuberoot-Router und physis laufen bereits darauf. Workloads trennt sie aber nicht vom Kern. Damit Container zu einem Modul werden können, fehlen der Kubernetes-API selbst vier Mechanismen, und in unserer Testumgebung haben wir jede Lücke mit einer eigenen Übergangslösung gefüllt:

1. Eine einzelne Ressource der Core-Gruppe `v1` an einen anderen Server übergeben. Heute kann ein APIService nur die gesamte Gruppe `/api` übergeben.
2. Verfügbarkeitsprüfungen für externe API Server im Generic Control Plane. Das Beispiel des KEP schaltet sie ab, sodass ein eingestecktes Modul nie verfügbar wird.
3. Pods und Nodes nachschlagen, wenn Service-Account-Tokens ausgestellt und geprüft werden. Ein Kern ohne Pods kann kein an einen Pod gebundenes Token ausstellen.
4. Dem Modul Zugriff auf die Admission-Regeln, Quotas und admission webhooks des Kerns geben, ohne sie zu kopieren.

Hinzu kommt ein Conformance-Profil für einen Kern ohne Workloads, ohne das sich nicht prüfen lässt, ob ein solcher Kern noch Kubernetes ist. Alle vier Änderungen sind klein, und jede ist für sich nützlich, auch ohne die Idee, Container herauszunehmen.

## So probieren Sie es aus

Alles aus diesem Artikel können Sie selbst nachvollziehen. Das Repository [tym83/uncontained](https://github.com/tym83/uncontained) enthält den Kern, den Agenten für jedes System, die Android-App, den Image-Konverter, beide Container-Module, die Skripte der Testumgebung und Terminalaufnahmen zu jedem Abschnitt. Router und Gateway auf dem KEP-4080-Kern werden aus [kuberoot](https://github.com/kuberoot-dev/kuberoot) gebaut, physis aus [kuberoot-dev/physis](https://github.com/kuberoot-dev/physis).

Der Linux-Kernel weiß nichts von Debian, systemd oder Docker, und genau deshalb laufen Telefone, Supercomputer und Router auf ihm. Kubernetes kann denselben Weg gehen: ein Kern mit einer API und einer Reconciliation-Schleife, Workload-Module für jedes Betriebssystem und eine Paketschicht, die weiß, was wovon abhängt. KEP-4080 hat den ersten Schritt getan, und unsere Testumgebung zeigt, dass auch die übrigen machbar sind.
