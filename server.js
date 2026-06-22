const app = require('./src/app');
const sequelize = require('./src/config/database');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // Tenta conectar e sincronizar o banco de dados (sem limpar dados existentes)
    await sequelize.authenticate();
    console.log('✔ Conexão com o banco de dados estabelecida com sucesso.');
    
    await sequelize.sync({ force: false });
    console.log('✔ Sincronização de modelos com o banco de dados concluída.');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor rodando na porta ${PORT}`);
      console.log(`🔗 Local: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Não foi possível inicializar o servidor ou conectar ao banco:', error);
    process.exit(1);
  }
};

startServer();
