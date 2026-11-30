"""Use the current lesson's axle-split P4 topology in the retained project workbook."""
def adapt_script(filename, body):
    if str(filename).split('/')[-1] != 'project-model.js':
        return body
    changes = {
        "name:'并联混动'":"name:'P4 分轴混动'",
        '发动机和电机都可经耦合机构向车轮传递转矩。':'发动机经前轴变速器驱动前轮；后桥电机经减速器驱动后轮。两轴通过路面共同提供牵引力。',
        '发动机＋电机与耦合机构':'前轴发动机＋后桥电驱',
        '耦合后传动机构':'前轴变速器＋后桥减速器',
        '油箱 → 发动机，以及电池 → 逆变器 → 电机；两路在传动机构汇合 → 车轮':'油箱 → 发动机 → 前轴变速器 → 前轮；动力电池 → 逆变器 → 后桥电机与减速器 → 后轮',
    }
    for source,dest in changes.items():
        if source not in body:
            raise ValueError("Expected project model text missing: "+source)
        body=body.replace(source,dest)
    source="pair('爬坡预测','低速稳态、附着充足；输入 '"
    assert source in body
    return body.replace(source,"pair('爬坡预测',(book.drafts.architecture.car==='hev'?'此计算用等效动力轴表示前后轴合计输出。':'')+'低速稳态、附着充足；输入 '")
