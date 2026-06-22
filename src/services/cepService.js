const https = require('https');

/**
 * Consulta a API do ViaCEP para buscar os dados de endereço baseados no CEP.
 * 
 * @param {string} cep CEP a ser consultado (com ou sem caracteres especiais)
 * @returns {Promise<Object>} Dados do endereço mapeados
 */
const getAddressByCep = (cep) => {
  return new Promise((resolve, reject) => {
    const cleanCep = cep.replace(/\D/g, '');
    
    if (cleanCep.length !== 8) {
      return resolve({ error: 'Formato de CEP inválido. Deve conter 8 dígitos.' });
    }

    const url = `https://viacep.com.br/ws/${cleanCep}/json/`;

    https.get(url, (res) => {
      let rawData = '';

      res.on('data', (chunk) => {
        rawData += chunk;
      });

      res.on('end', () => {
        try {
          const parsedData = JSON.parse(rawData);
          
          if (parsedData.erro) {
            return resolve({ error: 'CEP não encontrado nas bases do ViaCEP.' });
          }

          // Retorna os dados estruturados de acordo com o padrão do nosso banco de dados
          resolve({
            zip: parsedData.cep,
            street: parsedData.logradouro,
            complement: parsedData.complemento,
            neighborhood: parsedData.bairro,
            city: parsedData.localidade,
            state: parsedData.uf
          });
        } catch (e) {
          resolve({ error: 'Erro ao interpretar a resposta da API ViaCEP.' });
        }
      });
    }).on('error', (err) => {
      console.error('Erro de conexão na consulta do CEP:', err.message);
      resolve({ error: 'Não foi possível conectar-se ao serviço do ViaCEP.' });
    });
  });
};

module.exports = {
  getAddressByCep
};
