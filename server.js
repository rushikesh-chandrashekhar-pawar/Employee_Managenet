require("dotenv").config();
const http = require("http");
const url = require("url");
const fs = require("fs");
const path = require("path");
const employee = require("./employee");

const port = process.env.DEFAULT_PORT;

const server = http.createServer((req, res) => {
    const urlParts = url.parse(req.url, true);
    const pathParts = urlParts.pathname.split("/");

    function sendJSON(status, data) {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify(data));
    }

    // Serve static CSS
    if (req.url.endsWith(".css") && req.method === "GET") {
        const filePath = path.join(__dirname, "public", req.url);
        fs.readFile(filePath, (err, content) => {
            if (err) {
                res.writeHead(404);
                res.end("CSS file not found");
            } else {
                res.writeHead(200, { "Content-Type": "text/css" });
                res.end(content);
            }
        });
        return;
    }

    // Serve index.html
    if (req.url === "/" && req.method === "GET") {
        const filePath = path.join(__dirname, "public", "index.html");
        fs.readFile(filePath, (err, content) => {
            if (err) {
                res.writeHead(500);
                res.end("Error loading HTML");
            } else {
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(content);
            }
        });
        return;
    }

    // Serve Add form (GET)
    if (req.url === "/add" && req.method === "GET") {
        const filePath = path.join(__dirname, "public", "add.html");
        fs.readFile(filePath, (err, content) => {
            if (err) {
                res.writeHead(500);
                res.end("Error loading Add Form");
            } else {
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(content);
            }
        });
        return;
    }

    // Handle Add form POST
    if (req.url === "/add" && req.method === "POST") {
        let body = "";
        req.on("data", data => body += data);
        req.on("end", () => {
            const contentType = req.headers["content-type"];
            if (contentType && contentType.includes("application/x-www-form-urlencoded")) {
                const parsed = new URLSearchParams(body);
                const newEmp = {
                    name: parsed.get("name"),
                    age: parseInt(parsed.get("age")),
                    salary: parseFloat(parsed.get("salary"))
                };
                if (!newEmp.name || isNaN(newEmp.age) || isNaN(newEmp.salary)) {
                    res.writeHead(400, { "Content-Type": "text/plain" });
                    res.end("Invalid input");
                    return;
                }
                employee.addEmployee(newEmp);
                res.writeHead(302, { Location: "/list" });
                res.end();
            } else {
                res.writeHead(400, { "Content-Type": "text/plain" });
                res.end("Invalid Content-Type");
            }
        });
        return;
    }

    // Serve employee list
    if (req.url === "/list" && req.method === "GET") {
        const filePath = path.join(__dirname, "public", "list.html");
        fs.readFile(filePath, "utf8", (err, content) => {
            if (err) {
                res.writeHead(500);
                res.end("Error loading List Page");
            } else {
                const employees = employee.getAllEmployees();
                const rows = employees.map(emp => `
                    <tr>
                        <td>${emp.id}</td>
                        <td>${emp.name}</td>
                        <td>${emp.age}</td>
                        <td>${emp.salary}</td>
                        <td>
                            <a href="/edit?id=${emp.id}">Edit</a> |
                            <a href="/delete?id=${emp.id}">Delete</a>
                        </td>
                    </tr>
                `).join("");

                const finalHtml = content.replace("{rows}", rows);
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(finalHtml);
            }
        });
        return;
    }

    // Serve Edit form
    if (req.url.startsWith("/edit") && req.method === "GET") {
        const id = parseInt(urlParts.query.id);
        const emp = employee.getEmployeeById(id);
        if (!emp) {
            res.writeHead(404);
            res.end("Employee not found");
            return;
        }
        const filePath = path.join(__dirname, "public", "edit.html");
        fs.readFile(filePath, "utf8", (err, content) => {
            if (err) {
                res.writeHead(500);
                res.end("Error loading Edit Form");
            } else {
                const html = content.replace("{id}", emp.id)
                    .replace("{name}", emp.name)
                    .replace("{age}", emp.age)
                    .replace("{salary}", emp.salary);
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(html);
            }
        });
        return;
    }

    // Handle Edit POST
    if (req.url === "/edit" && req.method === "POST") {
        let body = "";
        req.on("data", chunk => body += chunk);
        req.on("end", () => {
            const parsed = new URLSearchParams(body);
            const id = parseInt(parsed.get("id"));
            const updated = {
                name: parsed.get("name"),
                age: parseInt(parsed.get("age")),
                salary: parseFloat(parsed.get("salary"))
            };
            const success = employee.updateEmployee(id, updated);
            if (success) {
                res.writeHead(302, { Location: "/list" });
                res.end();
            } else {
                res.writeHead(404);
                res.end("Employee not found");
            }
        });
        return;
    }

    // Serve Delete form
    if (req.url.startsWith("/delete") && req.method === "GET") {
        const id = parseInt(urlParts.query.id);
        const emp = employee.getEmployeeById(id);
        if (!emp) {
            res.writeHead(404);
            res.end("Employee not found");
            return;
        }
        const filePath = path.join(__dirname, "public", "delete.html");
        fs.readFile(filePath, "utf8", (err, content) => {
            if (err) {
                res.writeHead(500);
                res.end("Error loading Delete Form");
            } else {
                const html = content.replace("{id}", emp.id).replace("{name}", emp.name);
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(html);
            }
        });
        return;
    }

    // Handle Delete POST
    if (req.url === "/delete" && req.method === "POST") {
        let body = "";
        req.on("data", chunk => body += chunk);
        req.on("end", () => {
            const parsed = new URLSearchParams(body);
            const id = parseInt(parsed.get("id"));
            employee.deleteEmployee(id);
            res.writeHead(302, { Location: "/list" });
            res.end();
        });
        return;
    }

    // API Routes
    if (req.url === "/api/employees" && req.method === "GET") {
        const all = employee.getAllEmployees();
        sendJSON(200, all);
        return;
    }

    if (req.url === "/api/employees" && req.method === "POST") {
        let body = "";
        req.on("data", data => body += data);
        req.on("end", () => {
            try {
                const emp = JSON.parse(body);
                const newEmp = employee.addEmployee(emp);
                sendJSON(201, newEmp);
            } catch (err) {
                sendJSON(400, { message: "Invalid JSON" });
            }
        });
        return;
    }

    if (pathParts[2] === "employees" && req.method === "GET" && pathParts[3]) {
        const id = parseInt(pathParts[3]);
        const emp = employee.getEmployeeById(id);
        emp ? sendJSON(200, emp) : sendJSON(404, { message: "Not found" });
        return;
    }

    if (pathParts[2] === "employees" && req.method === "PUT" && pathParts[3]) {
        const id = parseInt(pathParts[3]);
        let body = "";
        req.on("data", data => body += data);
        req.on("end", () => {
            try {
                const updated = JSON.parse(body);
                const result = employee.updateEmployee(id, updated);
                result ? sendJSON(200, result) : sendJSON(404, { message: "Not found" });
            } catch {
                sendJSON(400, { message: "Invalid JSON" });
            }
        });
        return;
    }

    if (pathParts[2] === "employees" && req.method === "DELETE" && pathParts[3]) {
        const id = parseInt(pathParts[3]);
        const deleted = employee.deleteEmployee(id);
        deleted ? sendJSON(204, {}) : sendJSON(404, { message: "Not found" });
        return;
    }

    // 404 Not Found
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
});

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
