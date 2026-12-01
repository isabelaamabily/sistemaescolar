
public class Aluno {

    private int idAluno;
    private String nome;
    private String situacao;

    public Aluno() {
    }

    public Aluno(int idAluno, String nome, String situacao) {
        this.idAluno = idAluno;
        this.nome = nome;
        this.situacao = situacao;
    }

    public int getIdAluno() {
        return idAluno;
    }

    public void setIdAluno(int idAluno) {
        this.idAluno = idAluno;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getSituacao() {
        return situacao;
    }

    public void setSituacao(String situacao) {
        this.situacao = situacao;
    }
}
