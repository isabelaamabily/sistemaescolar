
import java.sql.Date;

public class Avaliacao {

    private int idAvaliacao;
    private int idProfessor;
    private String nome;
    private String descricao;
    private Date data;

    public Avaliacao() {
    }

    public Avaliacao(int idAvaliacao, int idProfessor,
                     String nome, String descricao, Date data) {
        this.idAvaliacao = idAvaliacao;
        this.idProfessor = idProfessor;
        this.nome = nome;
        this.descricao = descricao;
        this.data = data;
    }

    public int getIdAvaliacao() {
        return idAvaliacao;
    }

    public void setIdAvaliacao(int idAvaliacao) {
        this.idAvaliacao = idAvaliacao;
    }

    public int getIdProfessor() {
        return idProfessor;
    }

    public void setIdProfessor(int idProfessor) {
        this.idProfessor = idProfessor;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public Date getData() {
        return data;
    }

    public void setData(Date data) {
        this.data = data;
    }
}