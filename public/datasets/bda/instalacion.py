"""La configuración de una instalación pseudodistribuida de Hadoop con varios errores, para revisarla en el tema 5
de Big Data Aplicado (estudio-ia).

CONFIG: nombre de fichero -> texto XML, como en $HADOOP_HOME/etc/hadoop.
DEFECTOS: algunos valores por defecto de Hadoop 3 (los de core-default.xml, hdfs-default.xml, etc.),
  que se aplican cuando una propiedad no aparece en los ficheros.
MAQUINA: cómo se llama la máquina y cuántos DataNodes tiene el clúster.
"""

MAQUINA = {"hostname": "nodo1", "datanodes": 1}

CONFIG = {
    "core-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>fs.defaultFS</name>
    <value>hdfs://localhost:9000</value>
  </property>
</configuration>
""",
    "hdfs-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>dfs.namenode.name.dir</name>
    <value>/datos/hdfs</value>
  </property>
  <property>
    <name>dfs.datanode.data.dir</name>
    <value>/datos/hdfs</value>
  </property>
</configuration>
""",
    "mapred-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>mapreduce.framework.name</name>
    <value>yarn</value>
  </property>
</configuration>
""",
    "yarn-site.xml": """<?xml version="1.0"?>
<configuration>
  <property>
    <name>yarn.resourcemanager.hostname</name>
    <value>nodo1</value>
  </property>
</configuration>
""",
}

DEFECTOS = {
    "fs.defaultFS": "file:///",
    "dfs.replication": "3",
    "dfs.blocksize": "134217728",
    "dfs.namenode.name.dir": "file://${hadoop.tmp.dir}/dfs/name",
    "dfs.datanode.data.dir": "file://${hadoop.tmp.dir}/dfs/data",
    "mapreduce.framework.name": "local",
    "yarn.resourcemanager.hostname": "0.0.0.0",
    "yarn.nodemanager.aux-services": "",
}
