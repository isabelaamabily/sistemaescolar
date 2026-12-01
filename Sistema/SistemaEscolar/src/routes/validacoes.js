
// Valida a matrícula do aluno
function validarMatricula(matricula) {
    return matricula !== undefined &&
        matricula !== null &&
        String(matricula).trim() !== '';
}

// Valida a carga horária da disciplina
function validarCargaHoraria(cargaHoraria) {
    const valor = Number(cargaHoraria);

    return Number.isInteger(valor) && valor > 0;
}

// Valida a nota da avaliação
function validarNota(nota) {
    const valor = Number(nota);

    return Number.isFinite(valor) &&
        valor >= 0 &&
        valor <= 10 &&
        Number(valor.toFixed(2)) === valor;
}

// Calcula a média das notas
function calcularMedia(notas) {
    if (!Array.isArray(notas) || notas.length === 0) {
        return 0;
    }

    const soma = notas.reduce((total, nota) => {
        return total + Number(nota);
    }, 0);

    return Number((soma / notas.length).toFixed(2));
}

module.exports = {
    validarMatricula,
    validarCargaHoraria,
    validarNota,
    calcularMedia
};
