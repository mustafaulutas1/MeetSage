const router = require('express').Router();
const { getTasks, createTask, updateTask, deleteTask } = require('../controllers/task.controller');

router.get('/', getTasks);           // tüm görevler (filtreli)
router.post('/', createTask);        // manuel görev oluştur
router.put('/:id', updateTask);      // güncelle
router.delete('/:id', deleteTask);   // sil

module.exports = router;
