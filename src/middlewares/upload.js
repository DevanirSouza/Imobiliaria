const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// Configura multer em memória para podermos passar pelo Sharp
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Formato de arquivo inválido. Apenas imagens são aceitas.'), false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // Limite de 5MB por foto
  },
  fileFilter
});

// Middleware Multer para fotos de imóveis (múltiplas)
const uploadPhotos = upload.array('images', 10);

// Middleware Multer para avatar do usuário (única)
const uploadAvatar = upload.single('avatar');

// Pipeline Sharp para processar imagens em background e salvar como WebP com Marca d'Água
const processImages = async (req, res, next) => {
  const uploadDir = path.join(__dirname, '../../public/uploads');
  
  // Garante a existência da pasta de uploads
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  // Criação dinâmica da marca d'água via SVG
  const watermarkSvg = Buffer.from(`
    <svg width="220" height="50">
      <style>
        .watermark {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-weight: 800;
          font-size: 14px;
          fill: #FFFFFF;
          fill-opacity: 0.6;
        }
        .bg-shadow {
          font-family: 'Plus Jakarta Sans', sans-serif;
          font-weight: 800;
          font-size: 14px;
          fill: #0F172A;
          fill-opacity: 0.4;
        }
      </style>
      <text x="12" y="32" class="bg-shadow">PREMIUM REAL ESTATE</text>
      <text x="10" y="30" class="watermark">PREMIUM REAL ESTATE</text>
    </svg>
  `);

  try {
    // Processamento de avatar do usuário
    if (req.file && req.file.fieldname === 'avatar') {
      const filename = `avatar-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
      const outputPath = path.join(uploadDir, filename);

      await sharp(req.file.buffer)
        .resize(350, 350, { fit: 'cover' })
        .webp({ quality: 80 })
        .toFile(outputPath);

      req.processedAvatar = `/uploads/${filename}`;
    }

    // Processamento de fotos do imóvel
    if (req.files && req.files.length > 0) {
      req.processedImages = [];
      
      for (const file of req.files) {
        const filename = `property-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
        const outputPath = path.join(uploadDir, filename);

        await sharp(file.buffer)
          .resize(1200, 800, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .webp({ quality: 80 })
          .composite([{
            input: watermarkSvg,
            gravity: 'southeast' // Canto inferior direito
          }])
          .toFile(outputPath);

        req.processedImages.push(`/uploads/${filename}`);
      }
    }

    next();
  } catch (err) {
    // Registra o erro mas não derruba a aplicação, repassa para o handler global
    console.error('Erro no processamento do Sharp:', err);
    next(err);
  }
};

module.exports = {
  uploadPhotos,
  uploadAvatar,
  processImages
};
