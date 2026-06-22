/**
 * Calcula a simulação de financiamento pelos sistemas SAC ou PRICE.
 * 
 * @param {number} propertyPrice Preço de venda do imóvel
 * @param {number} downPayment Valor de entrada
 * @param {number} annualInterestRate Taxa de juros anual (ex: 9.5)
 * @param {number} termMonths Prazo em meses (ex: 360)
 * @param {string} system Sistema de amortização ('SAC' ou 'PRICE')
 * @returns {Object} Dados detalhados da simulação financeira
 */
const calculateFinancing = (propertyPrice, downPayment, annualInterestRate, termMonths, system = 'SAC') => {
  const principal = propertyPrice - downPayment;
  if (principal <= 0) {
    return { error: 'O valor da entrada deve ser menor que o valor total do imóvel.' };
  }

  const monthlyInterestRate = (annualInterestRate / 100) / 12;
  const installments = [];
  let balance = principal;
  let totalInterest = 0;

  if (system.toUpperCase() === 'SAC') {
    // Amortização Constante
    const constantAmortization = principal / termMonths;

    for (let month = 1; month <= termMonths; month++) {
      const interest = balance * monthlyInterestRate;
      const payment = constantAmortization + interest;
      balance -= constantAmortization;
      totalInterest += interest;

      installments.push({
        month,
        payment: parseFloat(payment.toFixed(2)),
        amortization: parseFloat(constantAmortization.toFixed(2)),
        interest: parseFloat(interest.toFixed(2)),
        balance: parseFloat(Math.max(0, balance).toFixed(2))
      });
    }
  } else {
    // Tabela PRICE (Sistema Francês)
    // PMT = PV * (i * (1+i)^n) / ((1+i)^n - 1)
    let monthlyPayment = 0;
    if (monthlyInterestRate === 0) {
      monthlyPayment = principal / termMonths;
    } else {
      const factor = Math.pow(1 + monthlyInterestRate, termMonths);
      monthlyPayment = principal * (monthlyInterestRate * factor) / (factor - 1);
    }

    for (let month = 1; month <= termMonths; month++) {
      const interest = balance * monthlyInterestRate;
      const amortization = monthlyPayment - interest;
      balance -= amortization;
      totalInterest += interest;

      installments.push({
        month,
        payment: parseFloat(monthlyPayment.toFixed(2)),
        amortization: parseFloat(amortization.toFixed(2)),
        interest: parseFloat(interest.toFixed(2)),
        balance: parseFloat(Math.max(0, balance).toFixed(2))
      });
    }
  }

  return {
    financedAmount: principal,
    totalInterest: parseFloat(totalInterest.toFixed(2)),
    totalPaid: parseFloat((principal + totalInterest).toFixed(2)),
    firstInstallment: installments[0]?.payment || 0,
    lastInstallment: installments[installments.length - 1]?.payment || 0,
    installments: installments // Array completo contendo os dados detalhados mês a mês
  };
};

module.exports = {
  calculateFinancing
};
