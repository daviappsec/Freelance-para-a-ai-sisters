
const statusLoja = document.getElementById('statusLoja');

let configuracoesLoja = null;

// Consulta as configurações salvas no Supabase.
async function obterConfiguracoes() {
    try {
        const { data, error } = await window.supabaseClient
            .from('configuracoes')
            .select('funcionamento, delivery_ativo')
            .order('id', { ascending: true })
            .limit(1);

        if (error) {
            throw error;
        }

        if (!data || data.length === 0) {
            configuracoesLoja = null;
            return null;
        }

        configuracoesLoja = data[0];

        return configuracoesLoja;

    } catch (erro) {
        console.error('Erro ao carregar configurações da loja:', erro);
        return null;
    }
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
    const diaAnterior = diasSemana[(agora.getDay() + 6) % 7];

    const minutosAtuais = agora.getHours() * 60 + agora.getMinutes();

    const horarios = funcionamento?.horarios;

    if (!horarios) {
        return false;
    }

    const horarioHoje = horarios[diaAtual];

    if (horarioHoje?.ativo) {
        const abertura = converterHorarioEmMinutos(horarioHoje.abertura);
        const fechamento = converterHorarioEmMinutos(horarioHoje.fechamento);

        if (abertura !== null && fechamento !== null && abertura !== fechamento) {

            // Funcionamento normal.
            if (fechamento > abertura) {
                if (minutosAtuais >= abertura && minutosAtuais < fechamento) {
                    return true;
                }
            }

            // Funcionamento que atravessa a meia-noite.
            if (fechamento < abertura && minutosAtuais >= abertura) {
                return true;
            }
        }
    }

    // Verifica se o horário do dia anterior atravessa a meia-noite.
    const horarioAnterior = horarios[diaAnterior];

    if (horarioAnterior?.ativo) {
        const aberturaAnterior = converterHorarioEmMinutos(horarioAnterior.abertura);
        const fechamentoAnterior = converterHorarioEmMinutos(horarioAnterior.fechamento);

        if (
            aberturaAnterior !== null &&
            fechamentoAnterior !== null &&
            fechamentoAnterior < aberturaAnterior &&
            minutosAtuais < fechamentoAnterior
        ) {
            return true;
        }
    }

    return false;
}

function atualizarStatus(aberta) {
    if (!statusLoja) return;

    statusLoja.textContent = aberta ? 'Aberto' : 'Fechado';

    statusLoja.classList.toggle('aberto', aberta);
    statusLoja.classList.toggle('fechado', !aberta);

    statusLoja.setAttribute(
        'aria-label',
        aberta ? 'A loja está aberta' : 'A loja está fechada'
    );
}

function verificarFuncionamento() {
    if (!statusLoja) return;

    // Sem configurações, a loja aparece fechada.
    if (!configuracoesLoja?.funcionamento) {
        atualizarStatus(false);
        return;
    }

    const funcionamento = configuracoesLoja.funcionamento;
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

// Carrega as configurações e atualiza o status.
async function atualizarFuncionamento() {
    await obterConfiguracoes();
    verificarFuncionamento();
}

// Executa quando a página carrega.
atualizarFuncionamento();

// Atualiza as configurações a cada minuto.
setInterval(atualizarFuncionamento, 60000);

// Atualiza quando o usuário retorna à página.
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        atualizarFuncionamento();
    }
});
