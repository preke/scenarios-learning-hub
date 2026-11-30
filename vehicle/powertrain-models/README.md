# MotorLab 整车爆炸图

三个车型目录的 `model.glb` 含装配原位和展开动画。可在 Blender 中编辑。`viewer/topics.json` 把总成映射到课程与知识点，`viewer/models.json` 保存车型定义、机位与来源。

修改模型、课程映射或查看器后，在本目录执行以下命令。它会更新装配台就地读取的 `viewer/models-data.js`，并生成可单独打开的 `powertrain-atlas.html`。

```sh
python3 viewer/build-preview.py viewer/models.json ../powertrain-atlas.html
```

在上级 `vehicle` 目录运行 `python3 build-demo.py --out MotorLab-Demo.html`，即可将同一查看器和三份模型一起打包进完整课程网页。打开该文件或上级目录的 `index.html`，在「整车装配台」点「整车爆炸图」即可操作。原始几何和教学改编分别署名，详见各车型目录的 NOTICE.txt 与本目录 LICENSE.txt。
