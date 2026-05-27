# Лабораторна робота №2
## «Використання Docker образів за допомогою Kubernetes»

**Варіант 3** — Створити Deployment що доступний через Service.

---

## 1. Мета роботи

Вивчення основ Kubernetes.

---

## 2. Завдання

1. Налаштувати Minikube.
2. Створити Docker образ відповідно до завдання лабораторної роботи №1.
3. Створити yaml файл для використання образу відповідно до обраного завдання.
4. Перевірити роботу: `kubectl describe pod`, `kubectl logs`, `kubectl get nodes`, `kubectl get pods`.

---

## 3. Обладнання та матеріали

- Персональний комп'ютер (Linux, x86-64)
- Docker 29.1.3
- Minikube v1.38.1
- Kubernetes v1.35.1

---

## 4. Практична частина

### 4.1. Підготовка кластера

Запуск локального Minikube-кластера:

```bash
minikube start
```

Вивід:
```
* minikube v1.38.1 on Debian trixie/sid
* Using the docker driver based on existing profile
* Starting "minikube" primary control-plane node in "minikube" cluster
* Verifying Kubernetes components...
* Enabled addons: storage-provisioner, default-storageclass
* Done! kubectl is now configured to use "minikube" cluster and "default" namespace
```

Завантаження локально зібраного Docker-образу в Minikube:

```bash
minikube image load library-rest-api:latest
```

---

### 4.2. YAML-маніфест

Файл `deployment.yaml` містить три Kubernetes-ресурси:

#### Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: library-api
spec:
  replicas: 1
  selector:
    matchLabels:
      app: library-api
  template:
    spec:
      containers:
        - name: library-api
          image: library-rest-api:latest
          imagePullPolicy: Never        # використовує локальний образ у Minikube
          ports:
            - containerPort: 3000
          env:
            - name: DB_PATH
              value: /data/library.db
            - name: PORT
              value: "3000"
            - name: NODE_ENV
              value: production
          volumeMounts:
            - name: db-storage
              mountPath: /data
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 15
          readinessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
      volumes:
        - name: db-storage
          persistentVolumeClaim:
            claimName: library-db-pvc
```

#### PersistentVolumeClaim

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: library-db-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 1Gi
```

#### Service (NodePort)

```yaml
apiVersion: v1
kind: Service
metadata:
  name: library-api-service
spec:
  type: NodePort
  selector:
    app: library-api
  ports:
    - port: 3000
      targetPort: 3000
      nodePort: 30080
```

---

### 4.3. Розгортання

```bash
kubectl apply -f lab2/deployment.yaml
```

Вивід:
```
deployment.apps/library-api created
persistentvolumeclaim/library-db-pvc created
service/library-api-service created
```

---

### 4.4. Конфігурація кластера

**`kubectl get nodes`**

```
NAME       STATUS   ROLES           AGE   VERSION
minikube   Ready    control-plane   49s   v1.35.1
```

**`kubectl get pods`**

```
NAME                           READY   STATUS    RESTARTS   AGE
library-api-66d4886d45-vxgpg   1/1     Running   0          2m16s
```

**`kubectl get services`**

```
NAME                  TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)          AGE
kubernetes            ClusterIP   10.96.0.1      <none>        443/TCP          2m47s
library-api-service   NodePort    10.96.24.184   <none>        3000:30080/TCP   2m16s
```

---

### 4.5. Опис поду

**`kubectl describe pod library-api-66d4886d45-vxgpg`**

```
Name:             library-api-66d4886d45-vxgpg
Namespace:        default
Node:             minikube/192.168.49.2
Start Time:       Tue, 26 May 2026 21:39:30 +0300
Labels:           app=library-api
                  pod-template-hash=66d4886d45
Status:           Running
IP:               10.244.0.5
Controlled By:    ReplicaSet/library-api-66d4886d45

Containers:
  library-api:
    Image:    library-rest-api:latest
    Port:     3000/TCP
    State:    Running
    Ready:    True
    Restart Count: 0
    Liveness:  http-get http://:3000/health delay=10s period=15s
    Readiness: http-get http://:3000/health delay=5s period=10s
    Environment:
      DB_PATH:   /data/library.db
      PORT:      3000
      NODE_ENV:  production
    Mounts:
      /data from db-storage (rw)

Volumes:
  db-storage:
    Type: PersistentVolumeClaim
    ClaimName: library-db-pvc

Conditions:
  PodReadyToStartContainers   True
  Initialized                 True
  Ready                       True
  ContainersReady             True
  PodScheduled                True

Events:
  Normal  Scheduled  Successfully assigned default/library-api-66d4886d45-vxgpg to minikube
  Normal  Pulled     Container image already present on machine
  Normal  Created    Container created
  Normal  Started    Container started
```

---

### 4.6. Логи контейнера

**`kubectl logs library-api-66d4886d45-vxgpg`**

```
Using embedded SQLite database at /data/library.db
Seeding initial data...
Server running on port 3000
```

---

### 4.7. Перевірка доступності через Service

Отримання URL сервісу:

```bash
minikube service library-api-service --url
# http://192.168.49.2:30080
```

Перевірка ендпоінтів:

```bash
curl http://192.168.49.2:30080/health
# {"status":"ok"}

curl http://192.168.49.2:30080/authors
# [{"id":1,"name":"George Orwell","bio":"English novelist and essayist"},
#  {"id":2,"name":"Frank Herbert","bio":"American science fiction author"}]

curl http://192.168.49.2:30080/books
# [{"id":1,"title":"1984","author_id":1,"author_name":"George Orwell"},
#  {"id":2,"title":"Animal Farm","author_id":1,"author_name":"George Orwell"},
#  {"id":3,"title":"Dune","author_id":2,"author_name":"Frank Herbert"}]
```

Swagger UI доступний за адресою `http://192.168.49.2:30080/docs`.

---

### 4.8. Схема розгортання

```
┌─────────────────────────────────────────────┐
│                Minikube Cluster             │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │           Deployment                 │   │
│  │         library-api                  │   │
│  │                                      │   │
│  │  ┌────────────────────────────────┐  │   │
│  │  │  Pod: library-api-66d4886d45   │  │   │
│  │  │  Image: library-rest-api:latest│  │   │
│  │  │  Port: 3000                    │  │   │
│  │  │  Volume: /data (PVC)           │  │   │
│  │  └────────────────────────────────┘  │   │
│  └──────────────────────────────────────┘   │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │    Service: library-api-service      │   │
│  │    Type: NodePort                    │   │
│  │    Port: 3000 → NodePort: 30080      │   │
│  └──────────────────────────────────────┘   │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │  PVC: library-db-pvc (1Gi, RWO)     │   │
│  └──────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
         ↑
   http://192.168.49.2:30080
```

---

## 5. Висновки

В ході виконання лабораторної роботи було:

- Розгорнуто локальний Kubernetes-кластер за допомогою **Minikube**.
- Завантажено Docker-образ `library-rest-api:latest` з лабораторної роботи №1 у Minikube.
- Створено YAML-маніфест, який описує три ресурси: **Deployment**, **PersistentVolumeClaim** та **NodePort Service**.
- Налаштовано **liveness** та **readiness** probes для моніторингу стану контейнера.
- Под успішно запущений зі статусом `1/1 Running`, сервіс доступний ззовні кластера за адресою `http://192.168.49.2:30080`.
- Перевірено роботу всіх ендпоінтів REST API через Service, підтверджено коректну роботу та наявність початкових даних.
