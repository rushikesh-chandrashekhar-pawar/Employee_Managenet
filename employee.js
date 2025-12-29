require("dotenv").config();
const fs = require("fs");
const path = require("path");

const dataPath = path.join(__dirname, process.env.NOTES_FILE);

function getAllEmployees() {
    if (!fs.existsSync(dataPath)) return [];
    const raw = fs.readFileSync(dataPath);
    return JSON.parse(raw);
}

function saveEmployees(data) {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

function addEmployee(emp) {
    const employees = getAllEmployees();
    const newEmp = {
        id: employees.length ? employees[employees.length - 1].id + 1 : 1,
        ...emp
    };
    employees.push(newEmp);
    saveEmployees(employees);
    return newEmp;
}

function getEmployeeById(id) {
    const employees = getAllEmployees();
    return employees.find(e => e.id === id);
}

function updateEmployee(id, updated) {
    const employees = getAllEmployees();
    const index = employees.findIndex(e => e.id === id);
    if (index === -1) return false;
    employees[index] = { ...employees[index], ...updated };
    saveEmployees(employees);
    return employees[index];
}

function deleteEmployee(id) {
    let employees = getAllEmployees();
    const initialLength = employees.length;
    employees = employees.filter(e => e.id !== id);
    if (employees.length === initialLength) return false;
    saveEmployees(employees);
    return true;
}

module.exports = {
    getAllEmployees,
    addEmployee,
    getEmployeeById,
    updateEmployee,
    deleteEmployee
};
