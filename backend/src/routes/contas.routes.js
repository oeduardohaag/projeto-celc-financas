const { Router } = require('express');
const contasController = require('../controllers/contasController');
const authMiddleware = require('../middlewares/authMiddleware');
const multer = require('multer');

const router = Router();

router.use(authMiddleware);

const uploadPlanilha = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (/\.(xlsx|csv)$/i.test(file.originalname)) return callback(null, true);
    return callback(new Error('Formato inválido. Envie um arquivo .xlsx ou .csv.'));
  },
});


router.get('/graficos/mes', contasController.graficoPorMes);

router.get('/dashboard/saldos', contasController.consultarSaldos);

router.get('/configuracoes', contasController.obterConfiguracoes);
router.put('/configuracoes', contasController.salvarConfiguracoes);

router.get('/', contasController.listarContas);
router.post('/', contasController.criarConta);
router.get('/:id', contasController.buscarId);
router.put('/:id', contasController.atualizarConta)
router.patch('/:id/status', contasController.atualizarStatus);
router.delete('/:id', contasController.deletarConta);
router.post('/importar', (req, res, next) => {
  uploadPlanilha.single('arquivo')(req, res, (erro) => {
    if (erro) {
      const mensagem = erro.code === 'LIMIT_FILE_SIZE'
        ? 'O arquivo excede o limite de 5 MB.'
        : erro.message;
      return res.status(400).json({ status: 'erro', mensagem });
    }
    return next();
  });
}, contasController.importarPlanilha);

module.exports = router;