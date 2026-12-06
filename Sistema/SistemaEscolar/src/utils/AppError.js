/** Erro de regra de negócio com código HTTP controlado pela aplicação. */
class AppError extends Error {
    constructor(mensagem, status = 400) {
        super(mensagem);
        this.name = 'AppError';
        this.status = status;
    }
}
module.exports = AppError;
