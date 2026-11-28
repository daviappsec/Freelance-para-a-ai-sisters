
const CHAVE_CONFIGURACOES = 'acaiSistersConfiguracoes';

const statusLoja = document.getElementById('statusLoja');

function obterConfiguracoes() {
    try {
        const configuracoes = localStorage.getItem(CHAVE_CONFIGURACOES);

        return configuracoes ? JSON.parse(configuracoes) : null;
    } catch (erro) {
        console.error('Erro ao carregar configurações da loja:', erro);
        return null;
    }
}

function verificarHorarioFuncionamento(funcionamento) {
    const diasSemana = [
        'domingo',
        'segunda',
        'terca',
        'quarta',
        'quinta',
        'sexta',
        'sabado'
    ];

    const agora = new Date();

    const diaAtual = diasSemana[agora.getDay()];
    const minutosAtuais = agora.getHours() * 60 + agora.getMinutes();

    const horarios = funcionamento?.horarios;

    if (!horarios) {
        return false;
    }

    const horarioHoje = horarios[diaAtual];

    if (!horarioHoje || !horarioHoje.ativo) {
        return false;
    }

    const abertura = converterHorarioEmMinutos(horarioHoje.abertura);
    const fechamento = converterHorarioEmMinutos(horarioHoje.fechamento);

    if (abertura === null || fechamento === null || abertura === fechamento) {
        return false;
    }

    // Funcionamento normal, sem atravessar a meia-noite.
    if (fechamento > abertura) {
        return minutosAtuais >= abertura && minutosAtuais < fechamento;
    }

    // Funcionamento que atravessa a meia-noite.
    if (fechamento < abertura) {
        return minutosAtuais >= abertura || minutosAtuais < fechamento;
    }

    return false;
}

function converterHorarioEmMinutos(horario) {
    if (typeof horario !== 'string' || !/^\d{2}:\d{2}$/.test(horario)) {
        return null;
    }

    const [horas, minutos] = horario.split(':').map(Number);

    if (horas > 23 || minutos > 59) {
        return null;
    }

    return horas * 60 + minutos;
}

function verificarFuncionamento() {
    if (!statusLoja) return;

    const configuracoes = obterConfiguracoes();

    // Se ainda não houver configurações, a loja aparece fechada.
    if (!configuracoes?.funcionamento) {
        atualizarStatus(false);
        return;
    }

    const funcionamento = configuracoes.funcionamento;
    const modo = funcionamento.modo;

    let lojaAberta = false;

    if (modo === 'aberto') {
        lojaAberta = true;
    } else if (modo === 'fechado') {
        lojaAberta = false;
    } else {
        lojaAberta = verificarHorarioFuncionamento(funcionamento);
    }

    atualizarStatus(lojaAberta);
}

function atualizarStatus(aberta) {
    statusLoja.textContent = aberta ? 'Aberto' : 'Fechado';

    statusLoja.classList.toggle('aberto', aberta);
    statusLoja.classList.toggle('fechado', !aberta);

    statusLoja.setAttribute(
        'aria-label',
        aberta ? 'A loja está aberta' : 'A loja está fechada'
    );
}

// Verifica assim que a página carrega.
verificarFuncionamento();

// Atualiza o status a cada minuto.
setInterval(verificarFuncionamento, 60000);

// Atualiza também quando as configurações mudarem em outra aba.
window.addEventListener('storage', (evento) => {
    if (evento.key === CHAVE_CONFIGURACOES) {
        verificarFuncionamento();
    }
});
