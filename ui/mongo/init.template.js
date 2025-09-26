db = db.getSiblingDB('quikboard');
db.createUser({
    user: "MONGO_INITDB_ROOT_USERNAME",
    pwd: "MONGO_INITDB_ROOT_PASSWORD",
    roles: [{ role: "readWrite", db: "quikboard" }]
});

